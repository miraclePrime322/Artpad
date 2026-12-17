import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

function ProductsPage({ user, onAdd, onEdit }) {
  const dialog = useDialog();
  const [products, setProducts] = useState([]);
  const [lookups, setLookups] = useState(null);
  const [search, setSearch] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortMode, setSortMode] = useState("");

  const isAdmin = user.role === "Администратор";
  const hasTools = isAdmin || user.role === "Менеджер";

  async function loadData() {
    try {
      setProducts(await api("/api/products"));
      setLookups(await api("/api/lookups"));
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleDelete(event, product) {
    event.stopPropagation();
    const yes = await dialog.warning(
      `Удалить товар «${product.name}»? Отменить удаление будет нельзя.`
    );
    if (!yes) return;
    try {
      await api(`/api/products/${product.id}`, { method: "DELETE" });
      await loadData();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  const words = search.toLowerCase().split(" ").filter((word) => word !== "");
  const shown = products.filter((product) => {
    const text = [
      product.name,
      product.category,
      product.description,
      product.manufacturer,
      product.supplier,
      product.unit,
      product.size,
      product.surface,
    ].join(" ").toLowerCase();
    if (!words.every((word) => text.includes(word))) return false;
    if (supplierId !== "" && product.supplierId !== Number(supplierId)) return false;
    if (categoryId !== "" && product.categoryId !== Number(categoryId)) return false;
    return true;
  });

  if (sortMode !== "") {
    const [field, direction] = sortMode.split(":");
    const sign = direction === "asc" ? 1 : -1;
    shown.sort((a, b) => {
      if (field === "name") return a.name.localeCompare(b.name, "ru") * sign;
      return (a[field] - b[field]) * sign;
    });
  }

  return (
    <div>
      {hasTools && lookups && (
        <div className="toolbar">
          <input
            placeholder="Поиск"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
            <option value="">Все поставщики</option>
            {lookups.suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
            ))}
          </select>
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Все категории</option>
            {lookups.categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
            <option value="">Без сортировки</option>
            <option value="name:asc">Наименование (А–Я)</option>
            <option value="name:desc">Наименование (Я–А)</option>
            <option value="price:asc">Цена (по возрастанию)</option>
            <option value="price:desc">Цена (по убыванию)</option>
            <option value="stock:asc">Количество (по возрастанию)</option>
            <option value="stock:desc">Количество (по убыванию)</option>
          </select>
          {isAdmin && (
            <button className="accent" onClick={onAdd}>Добавить товар</button>
          )}
        </div>
      )}

      {shown.length === 0 && <p>Товары не найдены.</p>}

      {shown.map((product) => {
        let cardClass = "card";
        if (product.discount > 20) cardClass += " card-discount";
        if (product.stock === 0) cardClass += " card-empty";
        const finalPrice = product.price * (1 - product.discount / 100);

        return (
          <div
            key={product.id}
            className={cardClass}
            onClick={() => isAdmin && onEdit(product)}
          >
            <img
              src={product.photo ? "/" + product.photo : "/picture.png"}
              className="card-photo"
              alt="Фото"
            />
            <div className="card-info">
              <b>{product.category} | {product.name}</b>
              <div>Описание: {product.description}</div>
              <div>Производитель: {product.manufacturer}</div>
              <div>Поставщик: {product.supplier}</div>
              <div>Размер: {product.size} мм, {product.surface}, толщина {product.thickness} мм</div>
              <div>
                Цена:{" "}
                {product.discount > 0 ? (
                  <>
                    <span className="old-price">{product.price.toFixed(2)}</span>{" "}
                    <span>{finalPrice.toFixed(2)} ₽</span>
                  </>
                ) : (
                  <span>{product.price.toFixed(2)} ₽</span>
                )}
              </div>
              <div>Единица измерения: {product.unit}</div>
              <div>Количество на складе: {product.stock}</div>
            </div>
            <div className="card-side">
              <div className="discount-box">{product.discount} %</div>
              {isAdmin && (
                <button onClick={(event) => handleDelete(event, product)}>Удалить</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default ProductsPage;