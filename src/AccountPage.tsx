import { useState, type FormEvent } from "react";

export type AccountProfile = {
  name: string; email: string; role: string; phone: string | null;
  addressStreet: string | null; addressNumber: string | null; addressComplement: string | null;
  addressDistrict: string | null; addressCity: string | null; addressState: string | null;
  addressPostalCode: string | null;
};

export default function AccountPage({ apiUrl, profile, checking, profileError, onLogin, onLogout, onRetry, onProducts }: {
  apiUrl: string;
  profile: AccountProfile | null;
  checking: boolean;
  profileError: string;
  onLogin: (token: string) => void;
  onLogout: () => void;
  onRetry: () => void;
  onProducts: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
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
        {profile.role !== "Seller" && <div><dt>Endereço de entrega</dt><dd>{address || "Não informado"}</dd></div>}
      </dl>
      <div className="seller-product-actions">
        {profile.role === "Seller" && <button className="button button-primary" onClick={onProducts}>Meus produtos</button>}
        <button className="button button-ghost" onClick={onLogout}>Sair da conta</button>
      </div>
    </> : !apiUrl ? <p>A API de contas está indisponível.</p> : <>
      {error && <p role="alert" className="seller-error">{error}</p>}
      <form className="seller-form" onSubmit={login}>
        <label>E-mail<input name="email" type="email" autoComplete="username" required /></label>
        <label>Senha<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="button button-primary" disabled={busy}>{busy ? "Entrando…" : "Entrar na conta"}</button>
      </form>
    </>}
  </main>;
}
