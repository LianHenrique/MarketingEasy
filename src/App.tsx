import AccountPage, { type AccountProfile } from "./AccountPage";
import SellerProducts from "./SellerProducts";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight, BadgeCheck, Bookmark, Check, Compass, Facebook, Globe, Heart,
  Instagram, MapPin, Menu, MessageCircle, Phone, Plus, Search,
  Sparkles, Store, X
} from "lucide-react";

type Product = {
  id: string; name: string; shop: string; slug: string; category: string;
  price: number; image: string; description: string; badge?: string; likes: number;
};
type SellerInfo = {
  name: string; description: string; phone: string; whatsapp: string;
  instagram: string; facebook: string; tiktok: string; website: string;
  street: string; number: string; district: string; city: string; state: string; postalCode: string;
};

const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
type CatalogProduct = {
  id: string; name: string; storeName: string; storeSlug: string; category: string;
  price: number; imageUrl?: string | null; description?: string | null;
};
type CatalogResponse = { items: CatalogProduct[]; page: number; pageSize: number; total: number };
type CatalogState = "loading" | "ready" | "error" | "unconfigured";

const emptySeller: SellerInfo = {
  name: "", description: "", phone: "", whatsapp: "", instagram: "", facebook: "",
  tiktok: "", website: "", street: "", number: "", district: "", city: "", state: "", postalCode: ""
};
const categories = ["Tudo", "Moda", "Beleza", "Casa", "Alimentos", "Acessórios", "Papelaria"];
const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogState, setCatalogState] = useState<CatalogState>(API_URL ? "loading" : "unconfigured");
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const [category, setCategory] = useState("Tudo");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [showRegister, setShowRegister] = useState(false);
  const [accountType, setAccountType] = useState<"customer" | "seller">("customer");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSeller, setSelectedSeller] = useState<SellerInfo | null>(null);
  const [showSellerProducts, setShowSellerProducts] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [token, setToken] = useState(() => localStorage.getItem("marketingeasy_token") || localStorage.getItem("marketingeasy_seller_token") || "");
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [checkingAccount, setCheckingAccount] = useState(Boolean(token));
  const [profileError, setProfileError] = useState("");
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [showAccount, setShowAccount] = useState(false);

  function endSession() {
    localStorage.removeItem("marketingeasy_token");
    localStorage.removeItem("marketingeasy_seller_token");
    localStorage.removeItem("marketingeasy_user");
    setToken("");
    setProfile(null);
    setCheckingAccount(false);
    setProfileError("");
    setShowSellerProducts(false);
  }

  function startSession(nextToken: string) {
    localStorage.setItem("marketingeasy_token", nextToken);
    localStorage.removeItem("marketingeasy_seller_token");
    localStorage.removeItem("marketingeasy_user");
    setProfile(null);
    setProfileError("");
    setCheckingAccount(true);
    setToken(nextToken);
    setProfileAttempt((attempt) => attempt + 1);
  }

  useEffect(() => {
    if (!token) return;
    if (!API_URL) {
      setProfileError("A API de contas está indisponível.");
      setCheckingAccount(false);
      return;
    }
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 404) {
          endSession();
          return;
        }
        if (!response.ok) throw new Error("Não foi possível carregar sua conta.");
        const result: AccountProfile = await response.json();
        if (!controller.signal.aborted) setProfile(result);
      } catch {
        if (!controller.signal.aborted) setProfileError("Não foi possível carregar sua conta.");
      } finally {
        if (!controller.signal.aborted) setCheckingAccount(false);
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [token, profileAttempt]);

  const openAccount = () => {
    setShowSellerProducts(false);
    setShowAccount(true);
    setMobileMenu(false);
  };
  const openProducts = () => {
    setShowAccount(false);
    setShowSellerProducts(true);
    setMobileMenu(false);
  };
  const openCatalog = () => {
    setShowSellerProducts(false);
    setShowAccount(false);
  };


  useEffect(() => {
    if (!API_URL) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (query.trim()) params.set("search", query.trim());
    if (category !== "Tudo") params.set("category", category);

    const loadProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/api/products?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Falha ao carregar o catálogo.");
        const result: CatalogResponse = await response.json();
        const catalog = result.items.map((item) => ({
          id: String(item.id),
          name: item.name,
          shop: item.storeName,
          slug: item.storeSlug,
          category: item.category,
          price: Number(item.price),
          image: item.imageUrl || "",
          description: item.description || "",
          likes: 0
        }));

        if (controller.signal.aborted) return;
        const lastPage = Math.ceil(result.total / result.pageSize);
        if (page > Math.max(1, lastPage)) {
          setPage(Math.max(1, lastPage));
          return;
        }
        setPageCount(lastPage);
        setProducts(catalog);
        setCatalogState("ready");
      } catch {
        if (!controller.signal.aborted) setCatalogState("error");
      }
    };

    const timer = window.setTimeout(() => void loadProducts(), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [catalogAttempt, category, page, query]);

  const changeFilters = (nextQuery: string, nextCategory: string) => {
    if (query === nextQuery && category === nextCategory && page === 1) return;
    if (API_URL) setCatalogState("loading");
    setQuery(nextQuery);
    setCategory(nextCategory);
    setPage(1);
  };

  const changePage = (nextPage: number) => {
    setCatalogState("loading");
    setPage(nextPage);
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
  };

  const hasFilters = Boolean(query.trim()) || category !== "Tudo";

  const openRegistration = (type: "customer" | "seller") => {
    if (type === "seller" && !profile) {
      openAccount();
      setNotice("Entre na sua conta ou faça o cadastro de cliente para abrir uma loja.");
      return;
    }
    if (type === "seller" && profile?.role === "Seller") {
      openProducts();
      return;
    }
    setAccountType(type);
    setShowRegister(true);
  };
  const register = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!API_URL) {
      setNotice("Formulário pronto, mas a API ainda não foi configurada. Defina VITE_API_URL para ativar os cadastros.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {};
    form.forEach((value, key) => { payload[key] = String(value); });
    if (accountType === "customer") payload.accountType = "customer";
    setSubmitting(true);
    try {
      const openingStore = accountType === "seller";
      const endpoint = openingStore ? "/api/stores/checkout" : "/api/auth/register";
      const response = await fetch(API_URL + endpoint, {
        method: "POST",
        headers: openingStore
          ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
          : { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const validationErrors = result.errors
          ? Object.values(result.errors).flat().join(" ")
          : "";
        throw new Error(result.message || validationErrors || "Não foi possível concluir o cadastro.");
      }

      if (openingStore) {
        if (typeof result.invoiceUrl !== "string" || !result.invoiceUrl.startsWith("https://")) {
          throw new Error("O Asaas não retornou o link de pagamento.");
        }
        window.location.assign(result.invoiceUrl);
        return;
      }
      if (typeof result.token === "string") startSession(result.token);
      setShowRegister(false);
      openAccount();
      setNotice("Cadastro de cliente concluído com sucesso!");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Falha ao conectar com a API.");
    } finally { setSubmitting(false); }
  };

  const openProductDetails = async (product: Product) => {
    setSelectedProduct(product);
    setSelectedSeller(emptySeller);
    if (!API_URL) return;
    try {
      const response = await fetch(`${API_URL}/api/products/${product.id}`);
      if (!response.ok) throw new Error("Não foi possível carregar os dados da loja.");
      const result = await response.json();
      const data = result.store ?? result.Store ?? result;
      setSelectedSeller({
        name: data.name || product.shop, description: data.description || "",
        phone: data.phone || "", whatsapp: data.whatsApp || data.whatsapp || "",
        instagram: data.instagramUrl || "", facebook: data.facebookUrl || "",
        tiktok: data.tikTokUrl || "", website: data.websiteUrl || "",
        street: data.addressStreet || "", number: data.addressNumber || "", district: data.addressDistrict || "",
        city: data.addressCity || "", state: data.addressState || "", postalCode: data.addressPostalCode || ""
      });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível carregar os dados da loja.");
    }
  };
  const seller = selectedSeller ?? emptySeller;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={openCatalog} aria-label="MarketingEasy início"><span className="brand-mark"><Sparkles size={20} /></span><span>marketing<span className="brand-accent">easy</span><small>DESCUBRA. CONECTE. VALORIZE.</small></span></a>
        <nav className={mobileMenu ? "main-nav open" : "main-nav"}>
          <a className="nav-link active" href="#explorar" onClick={openCatalog}><Compass size={17} /> Explorar</a>
          <a className="nav-link" href="#lojas" onClick={openCatalog}><Store size={17} /> Para lojas</a>
          <a className="nav-link" href="#como-funciona" onClick={openCatalog}>Como funciona</a>
        </nav>
        <div className="top-actions">
          <button className="button button-ghost" aria-pressed={showAccount} onClick={openAccount}>{token ? "Minha conta" : "Entrar"}</button>
          {profile?.role === "Seller" && <button className="button button-ghost" aria-pressed={showSellerProducts} onClick={openProducts}><Store size={17} /> Meus produtos</button>}
          {!token && <button className="button button-ghost login-button" onClick={() => openRegistration("customer")}>Cadastro de cliente</button>}
          <button className="button button-primary" onClick={() => openRegistration("seller")}><Plus size={17} /> Cadastrar loja</button>
        </div>
        <button className="icon-button mobile-toggle" aria-label="Abrir menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      </header>

      {showAccount ? <AccountPage apiUrl={API_URL} profile={profile} token={token} onOpenStore={() => openRegistration("seller")} onCreateAccount={() => openRegistration("customer")} checking={checkingAccount} profileError={profileError} onLogin={startSession} onLogout={endSession} onRetry={() => { setProfileError(""); setCheckingAccount(true); setProfileAttempt((attempt) => attempt + 1); }} onProducts={openProducts} /> : showSellerProducts && profile?.role === "Seller" ? <SellerProducts token={token} onSessionExpired={() => { endSession(); openAccount(); }} apiUrl={API_URL} categories={categories.slice(1)} money={money} onCatalogChange={() => setCatalogAttempt((attempt) => attempt + 1)} /> : <main>
        <section className="hero" id="explorar">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> UM UNIVERSO DE POSSIBILIDADES</span>
            <h1>Boas ideias merecem <em>ser encontradas.</em></h1>
            <p>Descubra produtos únicos, conheça pequenas marcas e encontre quem transforma criatividade em coisas incríveis.</p>
            <div className="hero-search"><Search size={19} /><input value={query} onChange={(event) => changeFilters(event.target.value, category)} placeholder="O que você está procurando?" aria-label="Buscar produtos e lojas" /><button onClick={() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" })}>Buscar</button></div>
            <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><span><strong>Exploração gratuita</strong> — sem precisar criar conta.</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-photo hero-photo-main"><img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=90" alt="Loja independente com produtos expostos" /></div>
            <div className="hero-photo hero-photo-small"><img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=85" alt="Seleção de roupas e acessórios" /></div>
            <div className="floating-note"><span className="note-icon"><Heart size={17} fill="currentColor" /></span><span><strong>Feito com propósito</strong><small>Apoie quem cria.</small></span></div>
            <div className="hero-sparkle sparkle-one">✳</div><div className="hero-sparkle sparkle-two">✦</div>
          </div>
        </section>

        <section className="category-section" aria-label="Categorias">
          <div className="section-heading compact"><div><span className="eyebrow">EXPLORE DO SEU JEITO</span><h2>Encontre o que combina com você</h2></div><button className="text-link" onClick={() => { changeFilters("", "Tudo"); }}>Ver tudo <ArrowRight size={16} /></button></div>
          <div className="category-list">{categories.map((item, index) => <button key={item} className={category === item ? "category-chip selected" : "category-chip"} aria-pressed={category === item} onClick={() => changeFilters(query, item)}><span className="category-emoji">{["✳", "◈", "✿", "⌂", "☕", "✧", "▤"][index]}</span>{item}</button>)}</div>
        </section>

        <section className="catalog-section" id="catalogo">
          <div className="section-heading"><div><span className="eyebrow">FEITO POR QUEM AMA O QUE FAZ</span><h2>Descobertas para chamar de suas</h2><p>Produtos e marcas que merecem entrar no seu radar.</p></div></div>
          <div className="product-grid">
            {catalogState === "ready" && products.map((product) => <article className="product-card" key={product.id}>
              <div className="product-image" role="button" tabIndex={0} onClick={() => openProductDetails(product)} onKeyDown={(event) => { if (event.key === "Enter") openProductDetails(product); }}><img src={product.image} alt={product.name} loading="lazy" />{product.badge && <span className="product-badge">{product.badge}</span>}<button className={favorites.includes(product.id) ? "favorite-button liked" : "favorite-button"} aria-label="Curtir produto" onClick={(event) => { event.stopPropagation(); setFavorites((items) => items.includes(product.id) ? items.filter((id) => id !== product.id) : [...items, product.id]); }}><Heart size={18} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button><button className={saved.includes(product.id) ? "save-button saved" : "save-button"} aria-label="Salvar produto" onClick={(event) => { event.stopPropagation(); setSaved((items) => items.includes(product.id) ? items.filter((id) => id !== product.id) : [...items, product.id]); }}><Bookmark size={17} fill={saved.includes(product.id) ? "currentColor" : "none"} /></button></div>
              <div className="product-info"><span className="product-category">{product.category}</span><h3>{product.name}</h3><p className="shop-name"><Store size={13} /> {product.shop} <BadgeCheck size={13} className="verified" /></p><p className="product-description">{product.description}</p><div className="product-bottom"><strong>{money(product.price)}</strong><button className="discover-button" onClick={() => openProductDetails(product)}><Store size={15} /> Ver vendedor</button></div><div className="product-likes"><Heart size={13} /> {product.likes + (favorites.includes(product.id) ? 1 : 0)} pessoas gostaram</div></div>
            </article>)}
          </div>
          <div aria-live="polite">
            {catalogState === "loading" && <div className="load-more">Carregando produtos...</div>}
            {catalogState === "unconfigured" && <div className="empty-state">
              <h3>Catálogo indisponível</h3>
              <p>A conexão com o catálogo ainda não foi configurada.</p>
            </div>}
            {catalogState === "error" && <div className="empty-state">
              <h3>Não foi possível carregar o catálogo</h3>
              <button className="button button-primary" onClick={() => {
                setCatalogState("loading");
                setCatalogAttempt((attempt) => attempt + 1);
              }}>Tentar novamente</button>
            </div>}
            {catalogState === "ready" && products.length === 0 && !hasFilters && <div className="empty-state">
              <h3>Ainda não há produtos cadastrados</h3>
              <p>Os produtos publicados pelas lojas ativas aparecerão aqui.</p>
            </div>}
            {catalogState === "ready" && products.length === 0 && hasFilters && <div className="empty-state">
              <Search size={28} aria-hidden="true" />
              <h3>Nenhum produto encontrado</h3>
              <p>Tente outra busca ou escolha uma categoria diferente.</p>
              <button className="button button-primary" onClick={() => { changeFilters("", "Tudo"); }}>Limpar filtros</button>
            </div>}
          </div>
          {catalogState === "ready" && pageCount > 1 && <nav className="load-more" aria-label="Páginas do catálogo">
            <button className="button button-ghost" disabled={page === 1} onClick={() => changePage(page - 1)}>Anterior</button>
            <span>Página {page} de {pageCount}</span>
            <button className="button button-ghost" disabled={page === pageCount} onClick={() => changePage(page + 1)}>Próxima</button>
          </nav>}
        </section>

        <section className="seller-banner" id="lojas"><div className="seller-icon"><Store size={25} /></div><div><span className="eyebrow">SUA MARCA TEM ESPAÇO AQUI</span><h2>Você cria. O mundo descobre.</h2><p>Cadastre sua loja, escolha seu plano e apresente seus produtos para novos públicos.</p></div><button className="button button-light" onClick={() => openRegistration("seller")}>Quero cadastrar minha loja <ArrowRight size={17} /></button><div className="banner-decoration">✳</div></section>

        <section className="how-section" id="como-funciona"><div className="section-heading centered"><span className="eyebrow">SIMPLES PARA TODO MUNDO</span><h2>Um espaço para quem cria e para quem procura.</h2></div><div className="how-grid"><div className="how-card"><span className="how-number">01</span><div className="how-icon"><Compass /></div><h3>Descubra gratuitamente</h3><p>Qualquer pessoa pode explorar produtos e lojas, sem cadastro obrigatório.</p></div><div className="how-card"><span className="how-number">02</span><div className="how-icon"><Store /></div><h3>Cadastre sua loja</h3><p>Informe os dados comerciais, localização, redes sociais e escolha um plano.</p></div><div className="how-card"><span className="how-number">03</span><div className="how-icon"><MessageCircle /></div><h3>Conecte-se diretamente</h3><p>Conheça o vendedor e fale com ele pelos canais oficiais da loja.</p></div></div></section>
      </main>}

      <footer className="footer"><a className="brand footer-brand" href="#"><span className="brand-mark"><Sparkles size={18} /></span><span>marketing<span className="brand-accent">easy</span><small>DESCUBRA. CONECTE. VALORIZE.</small></span></a><span>Um lugar para boas ideias encontrarem seu público.</span><span>© 2026 MarketingEasy</span></footer>

      {notice && <div className="toast"><Check size={17} />{notice}<button onClick={() => setNotice("")} aria-label="Fechar aviso"><X size={15} /></button></div>}

      {showRegister && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRegister(false); }}><section className="modal register-modal"><button className="modal-close" onClick={() => setShowRegister(false)} aria-label="Fechar"><X /></button><span className="eyebrow">FAÇA PARTE DO MARKETINGEASY</span><h2>{accountType === "seller" ? "Cadastro de loja" : "Cadastro de cliente"}</h2><p className="modal-intro">{accountType === "seller" ? "Preencha os dados da sua empresa, escolha um plano e informe como será feita a cobrança." : "O cadastro é opcional. Você pode continuar explorando sem criar uma conta."}</p>
        <form onSubmit={register}>
          {accountType === "customer" && <>
          <h3>Dados de acesso</h3>
          <label>Nome completo / responsável<input name="name" autoComplete="name" required placeholder="Seu nome" /></label>
          <div className="form-row"><label>E-mail<input name="email" type="email" autoComplete="email" required placeholder="voce@email.com" /></label><label>Senha<input name="password" type="password" minLength={8} autoComplete="new-password" required placeholder="Mínimo de 8 caracteres" /></label></div>
          <div className="form-row"><label>Telefone<input name="phone" type="tel" placeholder="(27) 99999-9999" /></label><label>CPF (opcional)<input name="taxId" placeholder="000.000.000-00" inputMode="numeric" maxLength={14} /></label></div>
          </>}

          {accountType === "customer" ? <>
            <h3>Endereço de entrega <small>(opcional)</small></h3>
            <div className="form-row"><label>CEP<input name="addressPostalCode" autoComplete="postal-code" placeholder="00000-000" /></label><label>Cidade<input name="addressCity" autoComplete="address-level2" placeholder="Sua cidade" /></label></div>
            <div className="form-row"><label>Rua / avenida<input name="addressStreet" autoComplete="street-address" placeholder="Logradouro" /></label><label>Número<input name="addressNumber" placeholder="Nº" /></label></div>
            <div className="form-row"><label>Bairro<input name="addressDistrict" placeholder="Bairro" /></label><label>Estado<input name="addressState" placeholder="UF" maxLength={2} /></label></div>
            <label>Complemento<input name="addressComplement" placeholder="Apartamento, bloco, referência..." /></label>
          </> : <>
            <h3>Dados da loja</h3>
            <label>Telefone da loja<input name="phone" type="tel" required defaultValue={profile?.phone || ""} /></label>
            <label>Nome da loja<input name="storeName" required placeholder="Nome público da sua loja" /></label>
            <div className="form-row"><label>Identificador da loja<input name="storeSlug" required pattern="[a-zA-Z0-9-]+" title="Use somente letras sem acento, números e hífen." placeholder="minha-loja" /><small className="form-footnote">Use apenas letras sem acento, números e hífen. Esse identificador fará parte do endereço público da loja.</small></label><label>WhatsApp<input name="whatsApp" placeholder="5527999999999" /></label></div>
            <label>Descrição da loja<textarea name="storeDescription" rows={2} placeholder="Conte o que sua loja oferece..." /></label>
            <h3>Localização da loja</h3>
            <div className="form-row"><label>CEP<input name="addressPostalCode" required placeholder="00000-000" /></label><label>Rua / avenida<input name="addressStreet" required placeholder="Logradouro" /></label></div>
            <div className="form-row"><label>Número<input name="addressNumber" placeholder="Nº" /></label><label>Complemento<input name="addressComplement" placeholder="Sala, loja..." /></label></div>
            <div className="form-row"><label>Bairro<input name="addressDistrict" placeholder="Bairro" /></label><label>Cidade<input name="addressCity" required placeholder="Cidade" /></label></div>
            <label>Estado<input name="addressState" required maxLength={2} placeholder="UF" /></label>
            <h3>Redes sociais e contato</h3>
            <label>Instagram<input name="instagramUrl" type="url" placeholder="https://instagram.com/sualoja" /></label>
            <div className="form-row"><label>Facebook<input name="facebookUrl" type="url" placeholder="https://facebook.com/..." /></label><label>TikTok<input name="tikTokUrl" type="url" placeholder="https://tiktok.com/@..." /></label></div>
            <label>Site (opcional)<input name="websiteUrl" type="url" placeholder="https://sualoja.com.br" /></label>
            <h3>Plano de pagamento</h3>
            <label>Escolha seu plano<select name="paymentPlan" required defaultValue="Essencial"><option>Essencial</option><option>Profissional</option><option>Premium</option></select></label>
            <p className="form-footnote">O valor configurado será exibido na fatura do Asaas Sandbox.</p>
            <h3>Forma de pagamento</h3>
            <label>Como deseja pagar?<select name="paymentMethod" required defaultValue="Pix"><option>Pix</option><option>Cartão</option><option>Boleto</option></select></label>
            <h3>Dados para cobrança</h3>
            <label>Nome / razão social<input name="billingName" required placeholder="Titular da cobrança" /></label>
            <div className="form-row"><label>CPF/CNPJ de cobrança<input name="billingTaxId" required placeholder="Documento fiscal" /></label><label>E-mail de cobrança<input name="billingEmail" type="email" required placeholder="financeiro@email.com" /></label></div>
            <label>Endereço de cobrança<input name="billingAddress" required placeholder="Rua, número, bairro, cidade e UF" /></label>
            <label>CEP de cobrança<input name="billingPostalCode" placeholder="00000-000" /></label>
            <p className="secure-note">Não informe número de cartão ou código de segurança neste formulário. O pagamento de teste é feito na página do Asaas Sandbox.</p>
          </>}
          <button className="button button-primary submit-button" type="submit" disabled={submitting}>{submitting ? "Enviando..." : accountType === "seller" ? "Ir para o pagamento" : "Criar cadastro de cliente"}</button>
          <small className="form-footnote">Você pode navegar e visualizar anúncios sem cadastro.</small>
        </form></section></div>}

      {selectedProduct && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelectedProduct(null); setSelectedSeller(null); } }}><section className="modal seller-detail-modal"><button className="modal-close" onClick={() => { setSelectedProduct(null); setSelectedSeller(null); }} aria-label="Fechar"><X /></button><span className="eyebrow">CONHEÇA QUEM VENDE</span><h2>{seller.name}</h2><p className="modal-intro">{seller.description}</p><div className="seller-detail-address"><MapPin size={18} /><span>{[seller.street, seller.number, seller.district, seller.city, seller.state].filter(Boolean).join(", ") || "Localização não informada"}</span></div>{seller.phone && <div className="seller-contact-row"><Phone size={17} /><span>{seller.phone}</span></div>}<h3>Encontre a loja nas redes</h3><div className="seller-socials">{seller.whatsapp && <a href={`https://wa.me/${seller.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá! Tenho interesse no produto: ${selectedProduct.name}.`)}`} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a>}{seller.instagram && <a href={seller.instagram} target="_blank" rel="noreferrer"><Instagram /> Instagram</a>}{seller.facebook && <a href={seller.facebook} target="_blank" rel="noreferrer"><Facebook /> Facebook</a>}{seller.tiktok && <a href={seller.tiktok} target="_blank" rel="noreferrer"><Globe /> TikTok</a>}{seller.website && <a href={seller.website} target="_blank" rel="noreferrer"><Globe /> Site</a>}{!seller.whatsapp && !seller.instagram && !seller.facebook && !seller.tiktok && !seller.website && <p className="form-footnote">O vendedor ainda não adicionou redes sociais.</p>}</div></section></div>}
    </div>
  );
}
