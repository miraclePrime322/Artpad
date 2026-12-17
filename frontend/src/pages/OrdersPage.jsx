import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

function OrdersPage({ user, onAdd, onEdit }) {
  const dialog = useDialog();
  const [orders, setOrders] = useState([]);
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

  return (
    <div>
      {isAdmin && (
        <div className="toolbar">
          <button className="accent" onClick={onAdd}>Добавить заказ</button>
        </div>
      )}
      {orders.length === 0 && <p>Заказов пока нет.</p>}
      {orders.map((order) => (
        <div key={order.id} className="card" onClick={() => isAdmin && onEdit(order)}>
          <div className="card-info">
            <b>Артикул заказа: {order.article}</b>
            <div>Статус заказа: {order.status}</div>
            <div>Адрес пункта выдачи: {order.address}</div>
            <div>Дата заказа: {order.orderDate.split("-").reverse().join(".")}</div>
            <div>Состав: {order.items || "—"}</div>
          </div>
          <div className="card-side">
            <div className="discount-box">
              Дата выдачи
              <br />
              {order.issueDate ? order.issueDate.split("-").reverse().join(".") : "—"}
            </div>
            {isAdmin && (
              <button onClick={(event) => handleDelete(event, order)}>Удалить</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default OrdersPage;