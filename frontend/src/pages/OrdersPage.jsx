import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";
import OrderForm from "./OrderForm";

function formatDate(isoDate) {
  if (!isoDate) return "—";
  return isoDate.split("-").reverse().join(".");
}

function OrdersPage({ user }) {
  const dialog = useDialog();
  const [orders, setOrders] = useState([]);
  const [modal, setModal] = useState(null);
  const isAdmin = user.role === "Администратор";

  async function loadOrders() {
    try {
      setOrders(await api("/api/orders"));
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleDelete(event, order) {
    event.stopPropagation();
    const yes = await dialog.warning(
      `Удалить заказ ${order.article}? Отменить удаление будет нельзя.`
    );
    if (!yes) return;
    try {
      await api(`/api/orders/${order.id}`, { method: "DELETE" });
      await loadOrders();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  const inWork = orders.filter((order) =>
    ["Новый", "В производстве", "Готов к выдаче"].includes(order.status)
  ).length;
  const issued = orders.filter((order) => order.status === "Выдан").length;

  return (
    <div>
      <section className="hero">
        <div>
          <span className="eyebrow">Заказы магазина</span>
          <h1>Список заказов</h1>
          <p>
            {isAdmin
              ? "Вы можете добавлять, изменять и удалять заказы. Нажмите на строку, чтобы открыть заказ."
              : "Вы можете просматривать заказы."}
          </p>
        </div>
        {isAdmin && (
          <button className="accent" onClick={() => setModal("new")}>+ Новый заказ</button>
        )}
      </section>

      <div className="stats">
        <div className="stat-card">
          <span className="stat-label">Всего заказов</span>
          <b className="stat-value">{orders.length}</b>
        </div>
        <div className="stat-card">
          <span className="stat-label">В работе</span>
          <b className="stat-value">{inWork}</b>
        </div>
        <div className="stat-card">
          <span className="stat-label">Выдано</span>
          <b className="stat-value">{issued}</b>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>Артикул</th>
              <th>Дата заказа</th>
              <th>Дата выдачи</th>
              <th>Пункт выдачи</th>
              <th>Состав</th>
              <th>Статус</th>
              {isAdmin && <th></th>}
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 8 : 7} className="empty">
                  Пока нет ни одного заказа.
                </td>
              </tr>
            )}
            {orders.map((order) => (
              <tr
                key={order.id}
                className={isAdmin ? "clickable" : ""}
                onClick={() => isAdmin && setModal(order)}
              >
                <td>{order.id}</td>
                <td><b>{order.article}</b></td>
                <td>{formatDate(order.orderDate)}</td>
                <td>{formatDate(order.issueDate)}</td>
                <td>{order.address}</td>
                <td>{order.items || "—"}</td>
                <td><span className="status">{order.status}</span></td>
                {isAdmin && (
                  <td>
                    <button className="danger" onClick={(event) => handleDelete(event, order)}>
                      Удалить
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <OrderForm
          order={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            loadOrders();
          }}
        />
      )}
    </div>
  );
}

export default OrdersPage;