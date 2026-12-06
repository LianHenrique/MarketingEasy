import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight, BadgeCheck, Bell, Bookmark, Camera, Check, ChevronDown,
  Compass, Heart, Menu, MessageCircle, Plus, Search, ShoppingBag, Sparkles,
  Store, TrendingUp, X
} from "lucide-react";

type Product = {
  id: number;
  name: string;
  shop: string;
  category: string;
  price: number;
  image: string;
  description: string;
  badge?: string;
  likes: number;
};

const initialProducts: Product[] = [
  { id: 1, name: "Bolsa Aurora em crochê", shop: "Ateliê da Nanda", category: "Moda", price: 139.9, image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85", description: "Feita à mão, com acabamento cuidadoso e fio de alta qualidade.", badge: "Feito à mão", likes: 128 },
  { id: 2, name: "Kit skincare natural", shop: "Botânica Essencial", category: "Beleza", price: 89.9, image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85", description: "Uma rotina leve de autocuidado com ingredientes de origem natural.", badge: "Mais querido", likes: 96 },
  { id: 3, name: "Café especial — 250g", shop: "Grão da Serra", category: "Alimentos", price: 42, image: "https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=900&q=85", description: "Torra artesanal, aroma marcante e sabor para aproveitar sem pressa.", likes: 74 },
  { id: 4, name: "Vaso orgânico de cerâmica", shop: "Casa Barro", category: "Casa", price: 76.5, image: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=85", description: "Peça artesanal para trazer personalidade aos seus espaços.", badge: "Peça única", likes: 112 },
  { id: 5, name: "Colar Sol dourado", shop: "Lume Acessórios", category: "Acessórios", price: 59.9, image: "https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=900&q=85", description: "Design delicado para acompanhar todos os momentos.", likes: 63 },
  { id: 6, name: "Caderno de capa artesanal", shop: "Papel & Afeto", category: "Papelaria", price: 34.9, image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=900&q=85", description: "Um espaço bonito para ideias, planos e histórias.", likes: 51 },
];

const categories = ["Tudo", "Moda", "Beleza", "Casa", "Alimentos", "Acessórios", "Papelaria"];

const money = (value: number) => value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function App() {
  const [products, setProducts] = useState(initialProducts);
  const [category, setCategory] = useState("Tudo");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [showPublish, setShowPublish] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "Tudo" || product.category === category;
    const term = query.trim().toLocaleLowerCase("pt-BR");
    const matchesQuery = !term || [product.name, product.shop, product.category].some((item) => item.toLocaleLowerCase("pt-BR").includes(term));
    return matchesCategory && matchesQuery;
  }), [products, category, query]);

  const toggleFavorite = (id: number) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const toggleSaved = (id: number) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  const publishProduct = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const shop = String(form.get("shop") || "").trim();
    const price = Number(String(form.get("price") || "").replace(",", "."));
    const image = String(form.get("image") || "").trim();
    const description = String(form.get("description") || "").trim();
    const newProduct: Product = {
      id: Date.now(), name, shop, price, image: image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
      description, category: String(form.get("category") || "Outros"), likes: 0, badge: "Novo"
    };
    setProducts((current) => [newProduct, ...current]);
    setCategory("Tudo");
    setQuery("");
    setShowPublish(false);
    setNotice("Produto publicado nesta demonstração!");
    window.setTimeout(() => setNotice(""), 3500);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="MarketingEasy início"><span className="brand-mark"><Sparkles size={20} /></span><span>marketing<span className="brand-accent">easy</span><small>DESCUBRA. CONECTE. VALORIZE.</small></span></a>
        <nav className={mobileMenu ? "main-nav open" : "main-nav"}>
          <a className="nav-link active" href="#explorar"><Compass size={17} /> Explorar</a>
          <a className="nav-link" href="#lojas"><Store size={17} /> Lojas</a>
          <a className="nav-link" href="#como-funciona"><TrendingUp size={17} /> Como funciona</a>
        </nav>
        <div className="top-actions">
          <button className="icon-button notification-button" aria-label="Notificações" onClick={() => setNotice("Você está em uma prévia. As notificações chegarão em breve.")}><Bell size={19} /></button>
          <button className="button button-ghost login-button" onClick={() => setShowLogin(true)}>Entrar</button>
          <button className="button button-primary" onClick={() => setShowPublish(true)}><Plus size={17} /> Criar publicação</button>
        </div>
        <button className="icon-button mobile-toggle" aria-label="Abrir menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu /></button>
      </header>

      <main>
        <section className="hero" id="explorar">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> UM UNIVERSO DE POSSIBILIDADES</span>
            <h1>Boas ideias merecem <em>ser encontradas.</em></h1>
            <p>Descubra produtos únicos, conheça pequenas marcas e encontre quem transforma criatividade em coisas incríveis.</p>
            <div className="hero-search"><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="O que você está procurando?" aria-label="Buscar produtos e lojas" /><button onClick={() => document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" })}>Buscar</button></div>
            <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><span><strong>Ideias independentes</strong> merecem espaço para crescer.</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-photo hero-photo-main"><img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1100&q=90" alt="Loja independente com produtos expostos" /></div>
            <div className="hero-photo hero-photo-small"><img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=85" alt="Seleção de roupas e acessórios" /></div>
            <div className="floating-note"><span className="note-icon"><Heart size={17} fill="currentColor" /></span><span><strong>Feito com propósito</strong><small>Apoie quem cria.</small></span></div>
            <div className="hero-sparkle sparkle-one">✳</div><div className="hero-sparkle sparkle-two">✦</div>
          </div>
        </section>

        <section className="category-section" aria-label="Categorias">
          <div className="section-heading compact"><div><span className="eyebrow">EXPLORE DO SEU JEITO</span><h2>Encontre o que combina com você</h2></div><button className="text-link" onClick={() => { setCategory("Tudo"); setQuery(""); }}>Ver tudo <ArrowRight size={16} /></button></div>
          <div className="category-list">{categories.map((item, index) => <button key={item} className={category === item ? "category-chip selected" : "category-chip"} onClick={() => setCategory(item)}><span className="category-emoji">{["✳", "◈", "✿", "⌂", "☕", "✧", "▤"][index]}</span>{item}</button>)}</div>
        </section>

        <section className="catalog-section" id="catalogo">
          <div className="section-heading"><div><span className="eyebrow">FEITO POR QUEM AMA O QUE FAZ</span><h2>Descobertas para chamar de suas</h2><p>Produtos e marcas que merecem entrar no seu radar.</p></div><button className="sort-button" onClick={() => setProducts((current) => [...current].reverse())}>Em destaque <ChevronDown size={16} /></button></div>
          <div className="product-grid">
            {filtered.map((product) => <article className="product-card" key={product.id}>
              <div className="product-image"><img src={product.image} alt={product.name} loading="lazy" />{product.badge && <span className="product-badge">{product.badge}</span>}<button className={favorites.includes(product.id) ? "favorite-button liked" : "favorite-button"} aria-label="Curtir produto" onClick={() => toggleFavorite(product.id)}><Heart size={18} fill={favorites.includes(product.id) ? "currentColor" : "none"} /></button><button className={saved.includes(product.id) ? "save-button saved" : "save-button"} aria-label="Salvar produto" onClick={() => toggleSaved(product.id)}><Bookmark size={17} fill={saved.includes(product.id) ? "currentColor" : "none"} /></button></div>
              <div className="product-info"><span className="product-category">{product.category}</span><h3>{product.name}</h3><p className="shop-name"><Store size={13} /> {product.shop} <BadgeCheck size={13} className="verified" /></p><p className="product-description">{product.description}</p><div className="product-bottom"><strong>{money(product.price)}</strong><button className="discover-button" onClick={() => setNotice("Em breve você poderá conversar diretamente com " + product.shop + ".")}><MessageCircle size={15} /> Conhecer</button></div><div className="product-likes"><Heart size={13} /> {product.likes + (favorites.includes(product.id) ? 1 : 0)} pessoas gostaram</div></div>
            </article>)}
          </div>
          {filtered.length === 0 && <div className="empty-state"><Search size={28} /><h3>Nenhum resultado por aqui</h3><p>Tente outra busca ou escolha uma categoria diferente.</p><button className="button button-primary" onClick={() => { setCategory("Tudo"); setQuery(""); }}>Limpar filtros</button></div>}
          <div className="load-more"><span>Você chegou ao fim das descobertas por enquanto.</span><Sparkles size={16} /></div>
        </section>

        <section className="seller-banner" id="lojas"><div className="seller-icon"><Store size={25} /></div><div><span className="eyebrow">SUA MARCA TEM ESPAÇO AQUI</span><h2>Você cria. O mundo descobre.</h2><p>Tenha sua vitrine, publique novidades e encontre novos clientes em um só lugar.</p></div><button className="button button-light" onClick={() => setShowPublish(true)}>Quero divulgar minha loja <ArrowRight size={17} /></button><div className="banner-decoration">✳</div></section>

        <section className="how-section" id="como-funciona"><div className="section-heading centered"><span className="eyebrow">SIMPLES PARA TODO MUNDO</span><h2>Um espaço para quem cria e para quem procura.</h2></div><div className="how-grid"><div className="how-card"><span className="how-number">01</span><div className="how-icon"><Compass /></div><h3>Descubra gratuitamente</h3><p>Explore produtos, encontre lojas e acompanhe marcas que fazem sentido para você.</p></div><div className="how-card"><span className="how-number">02</span><div className="how-icon"><Camera /></div><h3>Mostre o que você faz</h3><p>Crie sua loja, publique fotos e apresente seus produtos para novos públicos.</p></div><div className="how-card"><span className="how-number">03</span><div className="how-icon"><TrendingUp /></div><h3>Cresça com sua comunidade</h3><p>Construa relacionamentos, receba contatos e transforme visibilidade em oportunidades.</p></div></div></section>
      </main>

      <footer className="footer"><a className="brand footer-brand" href="#"><span className="brand-mark"><Sparkles size={18} /></span><span>marketing<span className="brand-accent">easy</span><small>DESCUBRA. CONECTE. VALORIZE.</small></span></a><span>Um lugar para boas ideias encontrarem seu público.</span><span>© 2026 MarketingEasy</span></footer>

      {notice && <div className="toast"><Check size={17} />{notice}<button onClick={() => setNotice("")} aria-label="Fechar aviso"><X size={15} /></button></div>}

      {showPublish && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPublish(false); }}><section className="modal"><button className="modal-close" onClick={() => setShowPublish(false)} aria-label="Fechar"><X /></button><span className="eyebrow">COMPARTILHE SUA CRIATIVIDADE</span><h2>Nova publicação</h2><p className="modal-intro">Adicione um produto à vitrine de demonstração.</p><form onSubmit={publishProduct}><label>Nome do produto<input name="name" placeholder="Ex.: Bolsa artesanal" required /></label><div className="form-row"><label>Nome da loja<input name="shop" placeholder="Sua marca" required /></label><label>Preço (R$)<input name="price" type="number" min="0.01" step="0.01" placeholder="49,90" required /></label></div><label>Categoria<select name="category">{categories.filter((item) => item !== "Tudo").map((item) => <option key={item}>{item}</option>)}</select></label><label>Link da imagem<input name="image" type="url" placeholder="https://..." /></label><label>Descrição<textarea name="description" rows={3} placeholder="Conte um pouco sobre seu produto..." required /></label><button className="button button-primary submit-button" type="submit"><Plus size={17} /> Publicar produto</button><small className="form-footnote">Prévia local: esta publicação não é enviada a um servidor.</small></form></section></div>}

      {showLogin && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowLogin(false); }}><section className="modal login-modal"><button className="modal-close" onClick={() => setShowLogin(false)} aria-label="Fechar"><X /></button><div className="login-mark"><ShoppingBag /></div><span className="eyebrow">BEM-VINDO AO MARKETINGEASY</span><h2>Entre para fazer parte.</h2><p className="modal-intro">O cadastro e a autenticação serão conectados na próxima etapa do projeto.</p><label>E-mail<input type="email" placeholder="voce@email.com" /></label><label>Senha<input type="password" placeholder="Sua senha" /></label><button className="button button-primary submit-button" onClick={() => { setShowLogin(false); setNotice("Login ainda não está conectado. Esta é a primeira versão visual."); }}>Continuar</button></section></div>}
    </div>
  );
}