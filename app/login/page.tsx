"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button, TextInput, Label, Card } from "@/components/ui";

type Mode = "login" | "signup" | "forgot";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  const handleSignup = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setMessage("Verifique seu e-mail para confirmar o cadastro.");
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/configuracoes`,
    });
    if (error) {
      setError(error.message);
    } else {
      setMessage("E-mail de recuperação enviado. Verifique sua caixa de entrada.");
    }
    setLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") handleLogin();
    else if (mode === "signup") handleSignup();
    else handleForgotPassword();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-mb-bg px-5">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-mb-accent">
            MeBetter
          </h1>
          <p className="mt-2 font-mono text-xs text-mb-text-muted">
            {mode === "login" && "Entre na sua conta"}
            {mode === "signup" && "Crie sua conta"}
            {mode === "forgot" && "Recupere sua senha"}
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Name field (signup only) */}
            {mode === "signup" && (
              <div>
                <Label size="sm" className="mb-1.5 block">
                  Nome
                </Label>
                <TextInput
                  placeholder="Seu nome..."
                  value={name}
                  onChange={setName}
                />
              </div>
            )}

            {/* Email */}
            <div>
              <Label size="sm" className="mb-1.5 block">
                E-mail
              </Label>
              <TextInput
                placeholder="seu@email.com"
                value={email}
                onChange={setEmail}
              />
            </div>

            {/* Password (not on forgot) */}
            {mode !== "forgot" && (
              <div>
                <Label size="sm" className="mb-1.5 block">
                  Senha
                </Label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-mb-border bg-mb-surface-hover px-3.5 py-2.5 font-mono text-sm text-mb-text outline-none transition-colors focus:border-mb-accent/50"
                />
              </div>
            )}

            {/* Error / Message */}
            {error && (
              <div className="rounded-lg border border-mb-red/30 bg-mb-red/10 px-3 py-2 text-xs text-mb-red">
                {error}
              </div>
            )}
            {message && (
              <div className="rounded-lg border border-mb-green/30 bg-mb-green/10 px-3 py-2 text-xs text-mb-green">
                {message}
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className={`w-full ${loading ? "opacity-60" : ""}`}
            >
              {loading
                ? "Aguarde..."
                : mode === "login"
                  ? "Entrar"
                  : mode === "signup"
                    ? "Criar conta"
                    : "Enviar e-mail"}
            </Button>
          </form>

          {/* Mode switchers */}
          <div className="mt-4 flex flex-col items-center gap-2">
            {mode === "login" && (
              <>
                <button
                  onClick={() => {
                    setMode("forgot");
                    setError(null);
                    setMessage(null);
                  }}
                  className="cursor-pointer border-none bg-transparent font-mono text-[11px] text-mb-text-muted transition-colors hover:text-mb-accent"
                >
                  Esqueci minha senha
                </button>
                <div className="text-xs text-mb-text-faint">
                  Não tem conta?{" "}
                  <button
                    onClick={() => {
                      setMode("signup");
                      setError(null);
                      setMessage(null);
                    }}
                    className="cursor-pointer border-none bg-transparent font-mono text-xs text-mb-accent transition-colors hover:underline"
                  >
                    Criar conta
                  </button>
                </div>
              </>
            )}
            {mode === "signup" && (
              <div className="text-xs text-mb-text-faint">
                Já tem conta?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setMessage(null);
                  }}
                  className="cursor-pointer border-none bg-transparent font-mono text-xs text-mb-accent transition-colors hover:underline"
                >
                  Entrar
                </button>
              </div>
            )}
            {mode === "forgot" && (
              <button
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setMessage(null);
                }}
                className="cursor-pointer border-none bg-transparent font-mono text-xs text-mb-accent transition-colors hover:underline"
              >
                ← Voltar ao login
              </button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
