import { Eye, EyeOff, Fingerprint, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

export type AccountProfile = {
  name: string; email: string; role: string; phone: string | null;
  addressStreet: string | null; addressNumber: string | null; addressComplement: string | null;
  addressDistrict: string | null; addressCity: string | null; addressState: string | null;
  addressPostalCode: string | null;
};

export default function AccountPage({ apiUrl, profile, checking, profileError, onLogin, onLogout, onRetry, onProducts, token, onOpenStore, onCreateAccount }: {
  apiUrl: string;
  profile: AccountProfile | null;
  checking: boolean;
  profileError: string;
  onLogin: (token: string) => void;
  onLogout: () => void;
  onRetry: () => void;
  onProducts: () => void;
  token: string;
  onOpenStore: () => void;
  onCreateAccount: () => void;
}) {
  const [loginMode, setLoginMode] = useState<"email" | "cpf">("email");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [invoiceUrl, setInvoiceUrl] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const isCustomer = profile?.role === "Customer";

  useEffect(() => {
    if (!token || !isCustomer || !apiUrl) return;
    const controller = new AbortController();
    fetch(apiUrl + "/api/stores/checkout", {
      headers: { Authorization: "Bearer " + token },
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) return;
      const result = await response.json();
      if (!controller.signal.aborted && typeof result.invoiceUrl === "string" && result.invoiceUrl.startsWith("https://")) {
        setInvoiceUrl(result.invoiceUrl);
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [apiUrl, token, isCustomer]);

  async function confirmPayment() {
    setBusy(true);
    setCheckoutNotice("");
    try {
      const response = await fetch(apiUrl + "/api/stores/checkout/confirm", {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.token !== "string") {
        throw new Error(result?.message || "Não foi possível verificar o pagamento.");
      }
      setInvoiceUrl("");
      onLogin(result.token);
    } catch (failure) {
      setCheckoutNotice(failure instanceof Error ? failure.message : "Não foi possível verificar o pagamento.");
    } finally {
      setBusy(false);
    }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [loginMode]: data.get("identifier"), password: data.get("password") }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.token !== "string") {
        throw new Error(result?.message || "Não foi possível entrar. Tente novamente.");
      }
      onLogin(result.token);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }

  const address = profile && [
    profile.addressStreet, profile.addressNumber, profile.addressComplement, profile.addressDistrict,
    [profile.addressCity, profile.addressState].filter(Boolean).join(" – "), profile.addressPostalCode,
  ].filter(Boolean).join(", ");

  return <main className="seller-workspace">
    <div className="section-heading"><div><h1>{profile || checking || profileError ? "Minha conta" : "Entrar"}</h1></div></div>
    {checking ? <p role="status">Carregando sua conta…</p> : profileError ? <>
      <p role="alert" className="seller-error">{profileError}</p>
      <div className="seller-product-actions">
        <button className="button button-primary" onClick={onRetry}>Tentar novamente</button>
        <button className="button button-ghost" onClick={onLogout}>Sair</button>
      </div>
    </> : profile ? <>
      <dl className="account-details">
        <div><dt>Nome</dt><dd>{profile.name}</dd></div>
        <div><dt>E-mail</dt><dd>{profile.email}</dd></div>
        <div><dt>Tipo de conta</dt><dd>{profile.role === "Seller" ? "Lojista" : "Cliente"}</dd></div>
        <div><dt>Telefone</dt><dd>{profile.phone || "Não informado"}</dd></div>
        <div><dt>Endereço de entrega</dt><dd>{address || "Não informado"}</dd></div>
      </dl>
      <div className="seller-product-actions">
        {profile.role === "Seller" && <button className="button button-primary" onClick={onProducts}>Meus produtos</button>}
        {isCustomer && !invoiceUrl && <button className="button button-primary" onClick={onOpenStore}>Abrir minha loja</button>}
        {isCustomer && invoiceUrl && <>
          <a className="button button-ghost" href={invoiceUrl} target="_blank" rel="noreferrer">Abrir fatura de teste</a>
          <button className="button button-primary" disabled={busy} onClick={() => void confirmPayment()}>{busy ? "Verificando…" : "Verificar pagamento"}</button>
        </>}
        <button className="button button-ghost" disabled={busy} onClick={() => { setInvoiceUrl(""); setCheckoutNotice(""); onLogout(); }}>Sair da conta</button>
      </div>
      {checkoutNotice && <p role="status">{checkoutNotice}</p>}
    </> : !apiUrl ? <p>A API de contas está indisponível.</p> : <>
      {error && <p role="alert" className="seller-error">{error}</p>}
      <form className="seller-form account-login" onSubmit={login}>
        <div className="login-methods" role="group" aria-label="Forma de entrar">
          <button type="button" aria-pressed={loginMode === "email"} onClick={() => { setLoginMode("email"); setError(""); }}><Mail size={17} /> E-mail</button>
          <button type="button" aria-pressed={loginMode === "cpf"} onClick={() => { setLoginMode("cpf"); setError(""); }}><Fingerprint size={17} /> CPF</button>
        </div>
        {loginMode === "email" ?
          <label key="email">E-mail<input name="identifier" type="email" placeholder="nome@exemplo.com" autoComplete="username" required /></label> :
          <label key="cpf">CPF<input name="identifier" type="text" inputMode="numeric" placeholder="000.000.000-00" autoComplete="username" maxLength={14} required /></label>}
        <label>Senha<span className="login-password">
          <input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required />
          <button type="button" className="icon-button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </span></label>
        <div className="seller-product-actions"><button className="button button-primary" disabled={busy}>{busy ? "Entrando…" : "Entrar na conta"}</button><button type="button" className="button button-ghost" disabled={busy} onClick={onCreateAccount}>Criar conta</button></div>
      </form>
    </>}
  </main>;
}
