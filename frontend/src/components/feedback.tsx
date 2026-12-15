import { AlertCircle } from "lucide-react";
import { ApiError } from "../services/api";
import { Button } from "./ui/button";

export function Failure({ error, retry }: { error: unknown; retry?: () => void }) {
  if (!error) return null;
  const known = error instanceof ApiError;
  return <div className="alert alert-red" role="alert">
    <AlertCircle size={19} />
    <div><strong>{known ? error.message : "The operation could not finish."}</strong>
      <p>{known ? error.recovery : "Try the current step again."}</p>
      {retry && <Button variant="outline" onClick={retry}>Retry</Button>}
    </div>
  </div>;
}

export function Loading({ label }: { label: string }) {
  return <section className="card skeleton-card" aria-busy="true" aria-live="polite">
    <h2>{label}</h2>
    <div className="skeleton w-2/3" /><div className="skeleton w-full" /><div className="skeleton w-4/5" />
    <div className="skeleton tall" /><div className="skeleton w-1/2" />
  </section>;
}
