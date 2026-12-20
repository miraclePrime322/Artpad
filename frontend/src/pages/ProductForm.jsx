import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

const emptyProduct = {
  name: "",
  categoryId: "",
  description: "",
  manufacturerId: "",
  supplierId: "",
  price: "",
  unit: "шт",
  stock: "",
  discount: "0",
  sizeId: "",
  surfaceId: "",
  thickness: "3",
};

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.readAsDataURL(file);
  });
}

function ProductForm({ product, onBack }) {
  const dialog = useDialog();
  const [form, setForm] = useState(product || emptyProduct);
  const [lookups, setLookups] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [savedId, setSavedId] = useState(null);

  useEffect(() => {
    api("/api/lookups")
      .then(setLookups)
      .catch((error) => dialog.error(error.message));
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function choosePhoto(event) {
    const file = event.target.files[0];
    if (file) {
      setPhotoFile(file);
      setPreview(URL.createObjectURL(file));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const input = {
      name: form.name,
      categoryId: Number(form.categoryId),
      description: form.description,
      manufacturerId: Number(form.manufacturerId),
      supplierId: Number(form.supplierId),
      price: Number(form.price),
      unit: form.unit,
      stock: Number(form.stock),
      discount: Number(form.discount),
      sizeId: Number(form.sizeId),
      surfaceId: Number(form.surfaceId),
      thickness: Number(form.thickness),
    };
    try {
      let id = product ? product.id : savedId;
      if (id) {
        await api(`/api/products/${id}`, { method: "PUT", body: JSON.stringify(input) });
      } else {
        id = await api("/api/products", { method: "POST", body: JSON.stringify(input) });
        setSavedId(id);
      }
      if (photoFile) {
        const data = await readAsDataUrl(photoFile);
        await api(`/api/products/${id}/photo`, {
          method: "POST",
          body: JSON.stringify({ data }),
        });
      }
      await dialog.info("Товар сохранён.");
      onBack();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  if (!lookups) return <p>Загрузка...</p>;

  return (
    <div>
      <button className="back" onClick={onBack}>← Назад к каталогу</button>
      <h1 className="page-title">
        {product ? "Редактирование товара" : "Добавление товара"}
      </h1>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-photo">
          <img
            src={preview || (product && product.photo ? "/" + product.photo : "/picture.png")}
            className="form-photo-img"
            alt="Фото"
          />
          <label className="file-label">
            Выбрать фото
            <input type="file" accept="image/jpeg,image/png" onChange={choosePhoto} />
          </label>
          <small>Фото будет обрезано до 300×200 пикселей.</small>
        </div>

        {product && (
          <label>
            ID
            <input value={product.id} readOnly />
          </label>
        )}
        <label>
          Наименование
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <label>
          Категория
          <select name="categoryId" value={form.categoryId} onChange={handleChange} required>
            <option value="">— выберите —</option>
            {lookups.categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          Описание
          <textarea name="description" value={form.description} onChange={handleChange} />
        </label>
        <label>
          Производитель
          <select name="manufacturerId" value={form.manufacturerId} onChange={handleChange} required>
            <option value="">— выберите —</option>
            {lookups.manufacturers.map((manufacturer) => (
              <option key={manufacturer.id} value={manufacturer.id}>{manufacturer.name}</option>
            ))}
          </select>
        </label>
        <label>
          Поставщик
          <select name="supplierId" value={form.supplierId} onChange={handleChange} required>
            <option value="">— выберите —</option>
            {lookups.suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
            ))}
          </select>
        </label>
        <div className="row">
          <label>
            Цена, ₽
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Единица измерения
            <input name="unit" value={form.unit} onChange={handleChange} required />
          </label>
        </div>
        <div className="row">
          <label>
            Количество на складе
            <input
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Скидка, % (от 0 до 50)
            <input
              name="discount"
              type="number"
              min="0"
              max="50"
              step="1"
              value={form.discount}
              onChange={handleChange}
              required
            />
          </label>
        </div>
        <div className="row">
          <label>
            Размер коврика, мм
            <select name="sizeId" value={form.sizeId} onChange={handleChange} required>
              <option value="">— выберите —</option>
              {lookups.sizes.map((size) => (
                <option key={size.id} value={size.id}>{size.name}</option>
              ))}
            </select>
          </label>
          <label>
            Тип поверхности
            <select name="surfaceId" value={form.surfaceId} onChange={handleChange} required>
              <option value="">— выберите —</option>
              {lookups.surfaces.map((surface) => (
                <option key={surface.id} value={surface.id}>{surface.name}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Толщина, мм (от 1 до 10)
          <input
            name="thickness"
            type="number"
            min="1"
            max="10"
            step="1"
            value={form.thickness}
            onChange={handleChange}
            required
          />
        </label>

        <div className="form-buttons">
          <button type="button" onClick={onBack}>Назад</button>
          <button type="submit" className="accent">Сохранить</button>
        </div>
      </form>
    </div>
  );
}

export default ProductForm;