mod auth;
mod db;
mod orders;
mod products;

use axum::extract::DefaultBodyLimit;
use axum::routing::{get, post, put};
use axum::Router;
use tower_http::cors::CorsLayer;
use tower_http::services::{ServeDir, ServeFile};

#[tokio::main]
async fn main() {
    let api = Router::new()
        .route("/api/login", post(auth::login))
        .route("/api/register", post(auth::register))
        .route("/api/lookups", get(db::get_lookups))
        .route("/api/products", get(products::list).post(products::create))
        .route("/api/products/:id", put(products::update).delete(products::remove))
        .route("/api/products/:id/photo", post(products::upload_photo))
        .route("/api/orders", get(orders::list).post(orders::create))
        .route("/api/orders/:id", put(orders::update).delete(orders::remove))
        .route("/api/checkout", post(orders::checkout));

    let app = api
        .nest_service("/images", ServeDir::new(db::app_dir().join("images")))
        .fallback_service(
            ServeDir::new("../frontend/dist")
                .not_found_service(ServeFile::new("../frontend/dist/index.html")),
        )
        .layer(DefaultBodyLimit::max(10 * 1024 * 1024))
        .layer(CorsLayer::permissive());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await.unwrap();
    println!("Сервер запущен: http://localhost:3000");
    axum::serve(listener, app).await.unwrap();
}