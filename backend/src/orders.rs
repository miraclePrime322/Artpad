use crate::db;
use axum::extract::{Path, Json};
use axum::http::StatusCode;
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Order {
    id: i64,
    article: String,
    status_id: i64,
    status: String,
    pickup_point_id: i64,
    address: String,
    order_date: String,
    issue_date: Option<String>,
    items: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrderInput {
    article: String,
    status_id: i64,
    pickup_point_id: i64,
    order_date: String,
    issue_date: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckoutInput {
    product_id: i64,
    quantity: i64,
    pickup_point_id: i64,
}

fn check(conn: &Connection, input: &OrderInput, id: i64) -> Result<(), String> {
    if input.article.trim().is_empty() {
        return Err("Не заполнен артикул заказа. Введите артикул, например ORD-0004.".to_string());
    }
    if input.order_date.is_empty() {
        return Err("Не указана дата заказа. Выберите дату в календаре.".to_string());
    }
    if let Some(issue_date) = &input.issue_date {
        if issue_date < &input.order_date {
            return Err("Дата выдачи раньше даты заказа. Исправьте одну из дат.".to_string());
        }
    }
    let same: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM orders WHERE article = ?1 AND id <> ?2",
            params![input.article.trim(), id],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    if same > 0 {
        return Err("Заказ с таким артикулом уже есть. Укажите другой артикул.".to_string());
    }
    Ok(())
}

pub async fn list() -> Result<Json<Vec<Order>>, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    let mut stmt = conn
        .prepare(
            "SELECT o.id, o.article, o.status_id, s.name, o.pickup_point_id,
             p.city || ', ' || p.address, o.order_date, o.issue_date,
             (SELECT group_concat(pr.name || ' × ' || oi.quantity, '; ')
              FROM order_items oi JOIN products pr ON pr.id = oi.product_id
              WHERE oi.order_id = o.id)
             FROM orders o
             JOIN order_statuses s ON s.id = o.status_id
             JOIN pickup_points p ON p.id = o.pickup_point_id
             ORDER BY o.id",
        )
        .map_err(|e| db::err(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Order {
                id: row.get(0)?,
                article: row.get(1)?,
                status_id: row.get(2)?,
                status: row.get(3)?,
                pickup_point_id: row.get(4)?,
                address: row.get(5)?,
                order_date: row.get(6)?,
                issue_date: row.get(7)?,
                items: row.get(8)?,
            })
        })
        .map_err(|e| db::err(e.to_string()))?;
    let mut orders = Vec::new();
    for row in rows {
        orders.push(row.map_err(|e| db::err(e.to_string()))?);
    }
    Ok(Json(orders))
}

pub async fn create(Json(input): Json<OrderInput>) -> Result<StatusCode, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    check(&conn, &input, 0).map_err(db::err)?;
    conn.execute(
        "INSERT INTO orders (article, status_id, pickup_point_id, order_date, issue_date)
         VALUES (?1, ?2, ?3, ?4, ?5)",
        params![
            input.article.trim(),
            input.status_id,
            input.pickup_point_id,
            input.order_date,
            input.issue_date
        ],
    )
    .map_err(|e| db::err(e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn update(
    Path(id): Path<i64>,
    Json(input): Json<OrderInput>,
) -> Result<StatusCode, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    check(&conn, &input, id).map_err(db::err)?;
    conn.execute(
        "UPDATE orders SET article = ?1, status_id = ?2, pickup_point_id = ?3,
         order_date = ?4, issue_date = ?5 WHERE id = ?6",
        params![
            input.article.trim(),
            input.status_id,
            input.pickup_point_id,
            input.order_date,
            input.issue_date,
            id
        ],
    )
    .map_err(|e| db::err(e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn remove(Path(id): Path<i64>) -> Result<StatusCode, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    conn.execute("DELETE FROM orders WHERE id = ?1", [id])
        .map_err(|e| db::err(e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

// Оформление заказа клиентом: создаём заказ «Новый», позицию и уменьшаем остаток на складе.
pub async fn checkout(
    Json(input): Json<CheckoutInput>,
) -> Result<Json<String>, (StatusCode, String)> {
    if input.quantity < 1 {
        return Err(db::err("Количество должно быть не меньше 1.".to_string()));
    }

    let mut conn = db::open().map_err(db::err)?;
    let product = conn.query_row(
        "SELECT name, stock FROM products WHERE id = ?1",
        [input.product_id],
        |row| Ok((row.get::<_, String>(0)?, row.get::<_, i64>(1)?)),
    );
    let (name, stock) = match product {
        Ok(value) => value,
        Err(rusqlite::Error::QueryReturnedNoRows) => {
            return Err(db::err(
                "Товар не найден. Обновите каталог и попробуйте снова.".to_string(),
            ))
        }
        Err(e) => return Err(db::err(e.to_string())),
    };
    if stock < input.quantity {
        return Err(db::err(format!(
            "На складе осталось {} шт. товара «{}». Уменьшите количество.",
            stock, name
        )));
    }

    let status_id: i64 = conn
        .query_row(
            "SELECT id FROM order_statuses WHERE name = 'Новый'",
            [],
            |row| row.get(0),
        )
        .map_err(|e| db::err(e.to_string()))?;

    let tx = conn.transaction().map_err(|e| db::err(e.to_string()))?;
    let count: i64 = tx
        .query_row("SELECT COUNT(*) FROM orders", [], |row| row.get::<_, i64>(0))
        .map_err(|e| db::err(e.to_string()))?;
    let mut number = count + 1;
    let article = loop {
        let candidate = format!("ORD-{:04}", number);
        let exists: i64 = tx
            .query_row(
                "SELECT COUNT(*) FROM orders WHERE article = ?1",
                [&candidate],
                |row| row.get(0),
            )
            .map_err(|e| db::err(e.to_string()))?;
        if exists == 0 {
            break candidate;
        }
        number += 1;
    };

    tx.execute(
        "INSERT INTO orders (article, status_id, pickup_point_id, order_date, issue_date)
         VALUES (?1, ?2, ?3, date('now', 'localtime'), NULL)",
        params![article, status_id, input.pickup_point_id],
    )
    .map_err(|e| db::err(e.to_string()))?;
    let order_id = tx.last_insert_rowid();
    tx.execute(
        "INSERT INTO order_items (order_id, product_id, quantity) VALUES (?1, ?2, ?3)",
        params![order_id, input.product_id, input.quantity],
    )
    .map_err(|e| db::err(e.to_string()))?;
    tx.execute(
        "UPDATE products SET stock = stock - ?1 WHERE id = ?2",
        params![input.quantity, input.product_id],
    )
    .map_err(|e| db::err(e.to_string()))?;
    tx.commit().map_err(|e| db::err(e.to_string()))?;

    Ok(Json(article))
}