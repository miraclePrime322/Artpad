use crate::db;
use axum::http::StatusCode;
use axum::Json;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct LoginInput {
    login: String,
    password: String,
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