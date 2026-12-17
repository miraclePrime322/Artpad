use axum::http::StatusCode;
use axum::Json;
use rusqlite::Connection;
use serde::Serialize;
use std::path::PathBuf;

#[derive(Serialize)]
pub struct Item {
    pub id: i64,
    pub name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Lookups {
    pub categories: Vec<Item>,
    pub manufacturers: Vec<Item>,
    pub suppliers: Vec<Item>,
    pub sizes: Vec<Item>,
    pub surfaces: Vec<Item>,
    pub statuses: Vec<Item>,
    pub pickup_points: Vec<Item>,
}

pub fn err(message: String) -> (StatusCode, String) {
    (StatusCode::BAD_REQUEST, message)
}

pub fn app_dir() -> PathBuf {
    std::env::current_dir().unwrap()
}

pub fn open() -> Result<Connection, String> {
    let conn = Connection::open(app_dir().join("artpad.db")).map_err(|e| e.to_string())?;
    conn.execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| e.to_string())?;

    let tables: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'users'",
            [],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    if tables == 0 {
        conn.execute_batch(include_str!("../db.sql"))
            .map_err(|e| e.to_string())?;
    }
    Ok(conn)
}

fn select_items(conn: &Connection, sql: &str) -> Result<Vec<Item>, String> {
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Item {
                id: row.get(0)?,
                name: row.get(1)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut items = Vec::new();
    for row in rows {
        items.push(row.map_err(|e| e.to_string())?);
    }
    Ok(items)
}

pub async fn get_lookups() -> Result<Json<Lookups>, (StatusCode, String)> {
    let conn = open().map_err(err)?;
    Ok(Json(Lookups {
        categories: select_items(&conn, "SELECT id, name FROM categories ORDER BY id").map_err(err)?,
        manufacturers: select_items(&conn, "SELECT id, name FROM manufacturers ORDER BY name").map_err(err)?,
        suppliers: select_items(&conn, "SELECT id, name FROM suppliers ORDER BY name").map_err(err)?,
        sizes: select_items(&conn, "SELECT id, name FROM sizes ORDER BY id").map_err(err)?,
        surfaces: select_items(&conn, "SELECT id, name FROM surface_types ORDER BY id").map_err(err)?,
        statuses: select_items(&conn, "SELECT id, name FROM order_statuses ORDER BY id").map_err(err)?,
        pickup_points: select_items(
            &conn,
            "SELECT id, city || ', ' || address FROM pickup_points ORDER BY city",
        )
        .map_err(err)?,
    }))
}