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