import { useEffect, useState } from "react";
import LoginPage from "./pages/LoginPage";
import ProductsPage from "./pages/ProductsPage";
import ProductForm from "./pages/ProductForm";
import OrdersPage from "./pages/OrdersPage";
import OrderForm from "./pages/OrderForm";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [item, setItem] = useState(null);

  let title = "Вход";
  if (page === "products") title = "Список товаров";
  if (page === "orders") title = "Заказы";
  if (page === "productForm") title = item ? "Редактирование товара" : "Добавление товара";
  if (page === "orderForm") title = item ? "Редактирование заказа" : "Добавление заказа";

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
    <div>
      <header className="header">
        <img src="/logo.png" className="logo" alt="Логотип" />
        <h1>{title}</h1>
        {page === "products" && canSeeOrders && (
          <button onClick={() => openPage("orders")}>Заказы</button>
        )}
        {page === "orders" && (
          <button onClick={() => openPage("products")}>Назад к товарам</button>
        )}
        <span className="user-name">{user.fullName}</span>
        <button
          onClick={() => {
            setUser(null);
            setPage("login");
          }}
        >
          Выход
        </button>
      </header>
      <main>
        {page === "products" && (
          <ProductsPage
            user={user}
            onAdd={() => openPage("productForm")}
            onEdit={(product) => openPage("productForm", product)}
          />
        )}
        {page === "productForm" && (
          <ProductForm product={item} onBack={() => openPage("products")} />
        )}
        {page === "orders" && (
          <OrdersPage
            user={user}
            onAdd={() => openPage("orderForm")}
            onEdit={(order) => openPage("orderForm", order)}
          />
        )}
        {page === "orderForm" && (
          <OrderForm order={item} onBack={() => openPage("orders")} />
        )}
      </main>
    </div>
  );
}

export default App;