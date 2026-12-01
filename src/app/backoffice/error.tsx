"use client";

import ui from "@/components/ui/ui.module.css";

export default function BackofficeError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className={`${ui.alert} ${ui.stack}`} role="alert">
      <p>
        Algo correu mal e a operação não foi concluída. Tenta outra vez; se voltar a acontecer,
        avisa quem gere o site.
      </p>
      <div>
        <button className={ui.buttonSecondary} type="button" onClick={reset}>
          Tentar outra vez
        </button>
      </div>
    </div>
  );
}
