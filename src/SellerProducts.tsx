import { useEffect, useState, type FormEvent } from "react";
import { Plus, Store } from "lucide-react";

const tokenKey = "marketingeasy_seller_token";

type ShopProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  imageUrl: string | null;
  isPublished: boolean;
};

type ShopCatalog = { name: string; isActive: boolean; products: ShopProduct[] };

async function responseError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  return new Error(body?.message || fallback);
}

export default function SellerProducts({ apiUrl, categories, money, onCatalogChange }: {
  apiUrl: string;
  categories: string[];
  money: (price: number) => string;
  onCatalogChange: () => void;
}) {
  const [token, setToken] = useState(() => localStorage.getItem(tokenKey) || "");
  const [catalog, setCatalog] = useState<ShopCatalog | null>(null);
  const [editor, setEditor] = useState<ShopProduct | "new" | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token || !apiUrl) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`${apiUrl}/api/products/mine`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem(tokenKey);
          setToken("");
          setEditor(null);
          throw new Error("Entre novamente com sua conta de lojista.");
        }
        if (!response.ok) throw await responseError(response, "Não foi possível carregar seus produtos.");
        const result: ShopCatalog = await response.json();
        if (!controller.signal.aborted) setCatalog(result);
      } catch (failure) {
        if (!controller.signal.aborted) setError((failure as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [apiUrl, revision, token]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (!response.ok) throw await responseError(response, "Não foi possível entrar.");
      const result = await response.json();
      if (result.user?.role !== "Seller" || !result.token) throw new Error("Use uma conta de lojista para entrar.");
      localStorage.setItem(tokenKey, result.token);
      setLoading(true);
      setToken(result.token);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function changeProduct(method: "POST" | "PUT" | "DELETE", id?: string, body?: object) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${apiUrl}/api/products${id ? `/${id}` : ""}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem(tokenKey);
        setToken("");
        setCatalog(null);
        setEditor(null);
        throw new Error("Entre novamente com sua conta de lojista.");
      }
      if (!response.ok) throw await responseError(response, "Não foi possível concluir a alteração.");
      setEditor(null);
      setMessage(method === "DELETE" ? "Produto excluído." : "Produto salvo.");
      setLoading(true);
      setRevision((value) => value + 1);
      onCatalogChange();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    const form = new FormData(event.currentTarget);
    const body = {
      name: form.get("name"),
      description: form.get("description"),
      category: form.get("category"),
      price: Number(form.get("price")),
      imageUrl: form.get("imageUrl") || null,
    };
    void changeProduct(editor === "new" ? "POST" : "PUT", editor === "new" ? undefined : editor.id, body);
  }

  const product = editor && editor !== "new" ? editor : null;

  return (
    <main className="seller-workspace">
      <div className="section-heading">
        <div><h1>{token ? "Meus produtos" : "Área da loja"}</h1>{token && catalog && <p>{catalog.name}</p>}</div>
        {token && <button className="button button-ghost" disabled={busy} onClick={() => {
          localStorage.removeItem(tokenKey);
          setToken("");
          setCatalog(null);
          setEditor(null);
          setLoading(false);
          setMessage("");
          setError("");
        }}>Sair</button>}
      </div>

      {error && <p role="alert" className="seller-error">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!apiUrl ? <p>A API da loja está indisponível.</p> : !token ? (
        <form className="seller-form" onSubmit={login}>
          <label>E-mail da conta<input name="email" type="email" autoComplete="username" required /></label>
          <label>Senha<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="button button-primary" disabled={busy}><Store size={17} /> {busy ? "Entrando…" : "Entrar como lojista"}</button>
        </form>
      ) : loading ? <p role="status">Carregando produtos…</p> : !catalog ? (
        <button className="button button-ghost" onClick={() => {
          setError("");
          setLoading(true);
          setRevision((value) => value + 1);
        }}>Tentar novamente</button>
      ) : (
        <>
          {catalog.isActive ? (
            <button className="button button-primary" disabled={busy || editor === "new"} onClick={() => { setError(""); setMessage(""); setEditor("new"); }}>
              <Plus size={17} /> Cadastrar produto
            </button>
          ) : <p>Sua loja precisa estar ativa para cadastrar novos produtos.</p>}
          {editor && <form className="seller-form seller-editor" key={product?.id || "new"} onSubmit={save}>
            <h2>{product ? "Editar produto" : "Cadastrar produto"}</h2>
            <label>Nome<input name="name" defaultValue={product?.name} required /></label>
            <label>Descrição<textarea name="description" defaultValue={product?.description} /></label>
            <div className="form-row">
              <label>Categoria<select name="category" defaultValue={product?.category || ""} required>
                <option value="" disabled>Selecione</option>
                {product?.category && !categories.includes(product.category) && <option>{product.category}</option>}
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select></label>
              <label>Preço (R$)<input name="price" type="number" min="0.01" max="9999999999999.99" step="0.01" defaultValue={product?.price} required /></label>
            </div>
            <label>URL da imagem (opcional)<input name="imageUrl" type="url" defaultValue={product?.imageUrl || ""} /></label>
            <div className="seller-product-actions">
              <button className="button button-primary" disabled={busy}>{busy ? "Salvando…" : "Salvar produto"}</button>
              <button className="button button-ghost" type="button" disabled={busy} onClick={() => setEditor(null)}>Cancelar</button>
            </div>
          </form>}
          {catalog.products.length === 0 ? <p className="seller-empty">Sua loja ainda não tem produtos.</p> : (
            <ul className="seller-products" aria-label="Produtos da loja">
              {catalog.products.map((item) => <li key={item.id}>
                <div><h2>{item.name}</h2><p>{item.category} · {item.isPublished && catalog.isActive ? "Publicado" : "Fora do catálogo"}</p>
                  {item.description && <p>{item.description}</p>}</div>
                <strong>{money(item.price)}</strong>
                <div className="seller-product-actions">
                  <button className="button button-ghost" disabled={busy} aria-label={`Editar ${item.name}`} onClick={() => { setError(""); setMessage(""); setEditor(item); }}>Editar</button>
                  <button className="button button-ghost seller-delete" disabled={busy} aria-label={`Excluir ${item.name}`} onClick={() => {
                    if (window.confirm(`Excluir “${item.name}”?`)) void changeProduct("DELETE", item.id);
                  }}>Excluir</button>
                </div>
              </li>)}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
