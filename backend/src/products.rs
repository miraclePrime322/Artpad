use crate::db;
use axum::extract::{Path, Json};
use axum::http::StatusCode;
use base64::{engine::general_purpose::STANDARD, Engine};
use image::imageops::FilterType;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use std::fs;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Product {
    id: i64,
    name: String,
    category_id: i64,
    category: String,
    description: String,
    manufacturer_id: i64,
    manufacturer: String,
    supplier_id: i64,
    supplier: String,
    price: f64,
    unit: String,
    stock: i64,
    discount: i64,
    size_id: i64,
    size: String,
    surface_id: i64,
    surface: String,
    thickness: i64,
    photo: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProductInput {
    name: String,
    category_id: i64,
    description: String,
    manufacturer_id: i64,
    supplier_id: i64,
    price: f64,
    unit: String,
    stock: i64,
    discount: i64,
    size_id: i64,
    surface_id: i64,
    thickness: i64,
}

#[derive(Deserialize)]
pub struct PhotoInput {
    data: String,
}

fn check(input: &ProductInput) -> Result<(), String> {
    if input.name.trim().is_empty() {
        return Err("Не заполнено наименование товара. Введите название и сохраните ещё раз.".to_string());
    }
    if input.price < 0.0 {
        return Err("Цена не может быть отрицательной. Укажите цену от 0.".to_string());
    }
    if input.stock < 0 {
        return Err("Количество на складе не может быть отрицательным. Укажите число от 0.".to_string());
    }
    if input.discount < 0 || input.discount > 50 {
        return Err("Скидка должна быть от 0 до 50 %. Исправьте значение скидки.".to_string());
    }
    if input.thickness < 1 || input.thickness > 10 {
        return Err("Толщина коврика должна быть от 1 до 10 мм. Исправьте значение толщины.".to_string());
    }
    Ok(())
}

pub async fn list() -> Result<Json<Vec<Product>>, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    let mut stmt = conn
        .prepare(
            "SELECT p.id, p.name, p.category_id, c.name, p.description,
             p.manufacturer_id, m.name, p.supplier_id, s.name, p.price, p.unit, p.stock,
             p.discount, p.size_id, z.name, p.surface_type_id, t.name, p.thickness, p.photo
             FROM products p
             JOIN categories c ON c.id = p.category_id
             JOIN manufacturers m ON m.id = p.manufacturer_id
             JOIN suppliers s ON s.id = p.supplier_id
             JOIN sizes z ON z.id = p.size_id
             JOIN surface_types t ON t.id = p.surface_type_id
             ORDER BY p.id",
        )
        .map_err(|e| db::err(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Product {
                id: row.get(0)?,
                name: row.get(1)?,
                category_id: row.get(2)?,
                category: row.get(3)?,
                description: row.get(4)?,
                manufacturer_id: row.get(5)?,
                manufacturer: row.get(6)?,
                supplier_id: row.get(7)?,
                supplier: row.get(8)?,
                price: row.get(9)?,
                unit: row.get(10)?,
                stock: row.get(11)?,
                discount: row.get(12)?,
                size_id: row.get(13)?,
                size: row.get(14)?,
                surface_id: row.get(15)?,
                surface: row.get(16)?,
                thickness: row.get(17)?,
                photo: row.get(18)?,
            })
        })
        .map_err(|e| db::err(e.to_string()))?;

    let mut products = Vec::new();
    for row in rows {
        products.push(row.map_err(|e| db::err(e.to_string()))?);
    }
    Ok(Json(products))
}

pub async fn create(Json(input): Json<ProductInput>) -> Result<Json<i64>, (StatusCode, String)> {
    check(&input).map_err(db::err)?;
    let conn = db::open().map_err(db::err)?;
    conn.execute(
        "INSERT INTO products (name, category_id, description, manufacturer_id, supplier_id,
         price, unit, stock, discount, size_id, surface_type_id, thickness)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
        params![
            input.name.trim(),
            input.category_id,
            input.description.trim(),
            input.manufacturer_id,
            input.supplier_id,
            (input.price * 100.0).round() / 100.0,
            input.unit.trim(),
            input.stock,
            input.discount,
            input.size_id,
            input.surface_id,
            input.thickness
        ],
    )
    .map_err(|e| db::err(e.to_string()))?;
    Ok(Json(conn.last_insert_rowid()))
}

pub async fn update(
    Path(id): Path<i64>,
    Json(input): Json<ProductInput>,
) -> Result<StatusCode, (StatusCode, String)> {
    check(&input).map_err(db::err)?;
    let conn = db::open().map_err(db::err)?;
    conn.execute(
        "UPDATE products SET name = ?1, category_id = ?2, description = ?3,
         manufacturer_id = ?4, supplier_id = ?5, price = ?6, unit = ?7, stock = ?8,
         discount = ?9, size_id = ?10, surface_type_id = ?11, thickness = ?12
         WHERE id = ?13",
        params![
            input.name.trim(),
            input.category_id,
            input.description.trim(),
            input.manufacturer_id,
            input.supplier_id,
            (input.price * 100.0).round() / 100.0,
            input.unit.trim(),
            input.stock,
            input.discount,
            input.size_id,
            input.surface_id,
            input.thickness,
            id
        ],
    )
    .map_err(|e| db::err(e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn remove(Path(id): Path<i64>) -> Result<StatusCode, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    let in_orders: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM order_items WHERE product_id = ?1",
            [id],
            |row| row.get(0),
        )
        .map_err(|e| db::err(e.to_string()))?;
    if in_orders > 0 {
        return Err(db::err(
            "Товар есть в заказах, удалить его нельзя. Сначала удалите заказы с этим товаром.".to_string(),
        ));
    }

    let photo: Option<String> = conn
        .query_row("SELECT photo FROM products WHERE id = ?1", [id], |row| row.get(0))
        .map_err(|e| db::err(e.to_string()))?;
    conn.execute("DELETE FROM products WHERE id = ?1", [id])
        .map_err(|e| db::err(e.to_string()))?;
    if let Some(name) = photo {
        let _ = fs::remove_file(db::app_dir().join(name));
    }
    Ok(StatusCode::NO_CONTENT)
}

pub async fn upload_photo(
    Path(id): Path<i64>,
    Json(input): Json<PhotoInput>,
) -> Result<StatusCode, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    let old_photo: Option<String> = conn
        .query_row("SELECT photo FROM products WHERE id = ?1", [id], |row| row.get(0))
        .map_err(|e| db::err(e.to_string()))?;

    let encoded = input
        .data
        .split(',')
        .nth(1)
        .ok_or_else(|| db::err("Некорректный формат изображения.".to_string()))?;
    let bytes = STANDARD
        .decode(encoded)
        .map_err(|_| db::err("Не удалось прочитать изображение.".to_string()))?;
    let picture = image::load_from_memory(&bytes)
        .map_err(|_| db::err("Не удалось открыть изображение. Выберите файл JPG или PNG.".to_string()))?;
    let small = picture.resize_to_fill(300, 200, FilterType::Triangle);

    let dir = db::app_dir().join("images");
    fs::create_dir_all(&dir).map_err(|e| db::err(e.to_string()))?;
    let stamp = SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs();
    let file_name = format!("product_{}_{}.jpg", id, stamp);
    small
        .to_rgb8()
        .save(dir.join(&file_name))
        .map_err(|e| db::err(e.to_string()))?;

    conn.execute(
        "UPDATE products SET photo = ?1 WHERE id = ?2",
        params![format!("images/{}", file_name), id],
    )
    .map_err(|e| db::err(e.to_string()))?;
    if let Some(name) = old_photo {
        let _ = fs::remove_file(db::app_dir().join(name));
    }
    Ok(StatusCode::NO_CONTENT)
}