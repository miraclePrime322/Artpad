import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

const emptyOrder = {
  article: "",
  statusId: "",
  pickupPointId: "",
  orderDate: "",
  issueDate: "",
};

function OrderForm({ order, onClose, onSaved }) {
  const dialog = useDialog();
  const [form, setForm] = useState(
    order ? { ...order, issueDate: order.issueDate || "" } : emptyOrder
  );
  const [lookups, setLookups] = useState(null);

  useEffect(() => {
    api("/api/lookups")
      .then(setLookups)
      .catch((error) => dialog.error(error.message));
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const input = {
      article: form.article,
      statusId: Number(form.statusId),
      pickupPointId: Number(form.pickupPointId),
      orderDate: form.orderDate,
      issueDate: form.issueDate === "" ? null : form.issueDate,
    };
    try {
      if (order) {
        await api(`/api/orders/${order.id}`, { method: "PUT", body: JSON.stringify(input) });
      } else {
        await api("/api/orders", { method: "POST", body: JSON.stringify(input) });
      }
      await dialog.info("Заказ сохранён.");
      onSaved();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{order ? "Редактирование заказа" : "Новый заказ"}</span>
            <h2>{order ? `Заказ ${order.article}` : "Оформление заказа"}</h2>
          </div>
          <button className="close" onClick={onClose}>×</button>
        </div>

        {!lookups ? (
          <p>Загрузка...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label>
              Артикул
              <input name="article" value={form.article} onChange={handleChange} required />
            </label>
            <label>
              Статус заказа
              <select name="statusId" value={form.statusId} onChange={handleChange} required>
                <option value="">— выберите —</option>
                {lookups.statuses.map((status) => (
                  <option key={status.id} value={status.id}>{status.name}</option>
                ))}
              </select>
            </label>
            <label>
              Адрес пункта выдачи
              <select name="pickupPointId" value={form.pickupPointId} onChange={handleChange} required>
                <option value="">— выберите —</option>
                {lookups.pickupPoints.map((point) => (
                  <option key={point.id} value={point.id}>{point.name}</option>
                ))}
              </select>
            </label>
            <div className="row">
              <label>
                Дата заказа
                <input
                  name="orderDate"
                  type="date"
                  value={form.orderDate}
                  onChange={handleChange}
                  required
                />
              </label>
              <label>
                Дата выдачи
                <input
                  name="issueDate"
                  type="date"
                  value={form.issueDate}
                  onChange={handleChange}
                />
              </label>
            </div>
            <div className="modal-foot">
              <button type="button" onClick={onClose}>Отмена</button>
              <button type="submit" className="accent">Сохранить</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default OrderForm;