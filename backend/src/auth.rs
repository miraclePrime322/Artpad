use crate::db;
use axum::http::StatusCode;
use axum::Json;
use rusqlite::params;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct LoginInput {
    login: String,
    password: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RegisterInput {
    login: String,
    password: String,
    full_name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct User {
    full_name: String,
    role: String,
}

pub async fn login(Json(input): Json<LoginInput>) -> Result<Json<User>, (StatusCode, String)> {
    let conn = db::open().map_err(db::err)?;
    let user = conn.query_row(
        "SELECT u.full_name, r.name FROM users u
         JOIN roles r ON r.id = u.role_id
         WHERE u.login = ?1 AND u.password = ?2",
        [input.login.trim(), input.password.as_str()],
        |row| {
            Ok(User {
                full_name: row.get(0)?,
                role: row.get(1)?,
            })
        },
    );
    match user {
        Ok(user) => Ok(Json(user)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Err(db::err(
            "Неверный логин или пароль. Проверьте раскладку и Caps Lock и повторите ввод."
                .to_string(),
        )),
        Err(e) => Err(db::err(e.to_string())),
    }
}

pub async fn register(Json(input): Json<RegisterInput>) -> Result<StatusCode, (StatusCode, String)> {
    let login = input.login.trim();
    let full_name = input.full_name.trim();
    if login.len() < 3 {
        return Err(db::err("Логин должен быть не короче 3 символов.".to_string()));
    }
    if input.password.len() < 6 {
        return Err(db::err("Пароль должен быть не короче 6 символов.".to_string()));
    }
    if full_name.is_empty() {
        return Err(db::err("Укажите ФИО.".to_string()));
    }
    let conn = db::open().map_err(db::err)?;
    let exists: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM users WHERE login = ?1",
            [login],
            |row| row.get(0),
        )
        .map_err(|e| db::err(e.to_string()))?;
    if exists > 0 {
        return Err(db::err(
            "Пользователь с таким логином уже есть. Придумайте другой логин.".to_string(),
        ));
    }
    // 3 — роль «Клиент» из db.sql
    conn.execute(
        "INSERT INTO users (login, password, full_name, role_id) VALUES (?1, ?2, ?3, 3)",
        params![login, input.password, full_name],
    )
    .map_err(|e| db::err(e.to_string()))?;
    Ok(StatusCode::NO_CONTENT)
}