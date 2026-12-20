import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

function CheckoutModal({ product, onClose, onDone }) {
  const dialog = useDialog();
  const [lookups, setLookups] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [pickupPointId, setPickupPointId] = useState("");

  useEffect(() => {
    api("/api/lookups")
      .then(setLookups)
      .catch((error) => dialog.error(error.message));
  }, []);

  const finalPrice = product.price * (1 - product.discount / 100);
  const count = Number(quantity) || 0;

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const article = await api("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          productId: product.id,
          quantity: count,
          pickupPointId: Number(pickupPointId),
        }),
      });
      await dialog.info(`Заказ ${article} оформлен. Статус: «Новый».`);
      onDone();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Оформление заказа</span>
            <h2>{product.name}</h2>
          </div>
          <button className="close" onClick={onClose}>×</button>
        </div>

        {!lookups ? (
          <p>Загрузка...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="checkout-row">
              <span>Цена за шт.</span>
              <b>{finalPrice.toFixed(2)} ₽</b>
            </div>
            <div className="checkout-row">
              <span>На складе</span>
              <b>{product.stock} {product.unit}</b>
            </div>
            <label>
              Количество
              <input
                type="number"
                min="1"
                max={product.stock}
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
            </label>
            <label>
              Пункт выдачи
              <select
                value={pickupPointId}
                onChange={(event) => setPickupPointId(event.target.value)}
                required
              >
                <option value="">— выберите —</option>
                {lookups.pickupPoints.map((point) => (
                  <option key={point.id} value={point.id}>{point.name}</option>
                ))}
              </select>
            </label>
            <div className="checkout-total">
              <span>Итого к оплате</span>
              <b>{(finalPrice * count).toFixed(2)} ₽</b>
            </div>
            <div className="modal-foot">
              <button type="button" onClick={onClose}>Отмена</button>
              <button type="submit" className="accent">Оформить заказ</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default CheckoutModal;