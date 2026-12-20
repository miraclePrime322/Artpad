import { useEffect, useState } from "react";
import Logo from "./Logo";
import LoginPage from "./pages/LoginPage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetail from "./pages/ProductDetail";
import ProductForm from "./pages/ProductForm";
import OrdersPage from "./pages/OrdersPage";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [item, setItem] = useState(null);

  let title = "Вход";
  if (page === "products") title = "Каталог ковриков";
  if (page === "product") title = "Карточка товара";
  if (page === "productForm") title = item ? "Редактирование товара" : "Добавление товара";
  if (page === "orders") title = "Заказы";

  useEffect(() => {
    document.title = "АртПад — " + title;
  }, [title]);

  function openPage(name, selected = null) {
    setItem(selected);
    setPage(name);
  }

  if (page === "login") {
    return (
      <LoginPage
        onLogin={(loggedUser) => {
          setUser(loggedUser);
          setPage("products");
        }}
      />
    );
  }

  const canSeeOrders = user.role === "Администратор" || user.role === "Менеджер";

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="brand" onClick={() => openPage("products")}>
            <Logo size={34} />
            <span className="brand-name">АРТПАД</span>
          </div>
          <nav className="nav">
            <button
              className={page === "products" || page === "product" ? "active" : ""}
              onClick={() => openPage("products")}
            >
              Каталог
            </button>
            {canSeeOrders && (
              <button
                className={page === "orders" ? "active" : ""}
                onClick={() => openPage("orders")}
              >
                Заказы
              </button>
            )}
          </nav>
          <div className="user-box">
            <span className="avatar">{user.fullName[0]}</span>
            <span className="user-info">
              <span className="user-name">{user.fullName}</span>
              <span className="user-role">{user.role}</span>
            </span>
            <button
              onClick={() => {
                setUser(null);
                setPage("login");
              }}
            >
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {page === "products" && (
          <ProductsPage
            user={user}
            onOpen={(product) => openPage("product", product)}
            onAdd={() => openPage("productForm")}
            onEdit={(product) => openPage("productForm", product)}
          />
        )}
        {page === "product" && (
          <ProductDetail
            user={user}
            product={item}
            onBack={() => openPage("products")}
            onEdit={(product) => openPage("productForm", product)}
            onDeleted={() => openPage("products")}
          />
        )}
        {page === "productForm" && (
          <ProductForm product={item} onBack={() => openPage("products")} />
        )}
        {page === "orders" && <OrdersPage user={user} />}
      </main>

      <footer className="footer">© ООО «АртПад» — дизайнерские коврики для мыши</footer>
    </div>
  );
}

export default App;