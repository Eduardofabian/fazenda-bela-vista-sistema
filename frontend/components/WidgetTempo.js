"use client";

// Previsão do tempo da fazenda via Open-Meteo (API pública, sem chave).
// Fetch direto do navegador pro Open-Meteo — é dado público sem autenticação,
// não tem motivo pra passar pelo backend Django só pra isso.
//
// Coordenada da Fazenda Bela Vista (Rondônia, ~140km de Porto Velho),
// confirmada pelo Eduardo via Google Maps em 04/12.
import { useEffect, useState } from "react";
import { CloudRain, Sun } from "lucide-react";
import Card from "./ui/Card";

const LATITUDE = -12.5412;
const LONGITUDE = -61.11;

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function rotuloDia(dataISO, indice) {
  if (indice === 0) return "Hoje";
  const data = new Date(`${dataISO}T12:00:00`);
  return DIAS_SEMANA[data.getDay()];
}

export default function WidgetTempo() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let cancelado = false;
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}` +
      `&current=temperature_2m,precipitation` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=America%2FSao_Paulo&forecast_days=6`;

    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error("falha na previsão");
        return res.json();
      })
      .then((json) => {
        if (!cancelado) setDados(json);
      })
      .catch(() => {
        if (!cancelado) setErro(true);
      });

    return () => {
      cancelado = true;
    };
  }, []);

  // Falha silenciosa: se a Open-Meteo não responder, não quebra o resto do
  // dashboard — só não mostra o card.
  if (erro) return null;
  if (!dados) {
    return (
      <Card>
        <p className="text-sm text-texto-sutil">Carregando previsão do tempo...</p>
      </Card>
    );
  }

  const tempAtual = Math.round(dados.current?.temperature_2m ?? 0);
  const dias = dados.daily?.time ?? [];

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sun size={20} className="shrink-0 text-terra-700" strokeWidth={2} />
          <div>
            <div className="text-2xl font-semibold tabular-nums text-mato-800">{tempAtual}°</div>
            <div className="text-xs text-texto-sutil">Fazenda Bela Vista agora</div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-6 gap-1 text-center">
        {dias.map((dataISO, i) => {
          const max = Math.round(dados.daily.temperature_2m_max[i]);
          const min = Math.round(dados.daily.temperature_2m_min[i]);
          const chuva = dados.daily.precipitation_probability_max[i];
          return (
            <div key={dataISO} className="rounded-md px-1 py-1.5">
              <div className="text-xs font-medium text-texto-sutil">{rotuloDia(dataISO, i)}</div>
              <div className="mt-1 text-sm font-semibold text-mato-800">
                {max}°<span className="text-texto-sutil">/{min}°</span>
              </div>
              {chuva >= 40 && (
                <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[11px] text-terra-700">
                  <CloudRain size={11} strokeWidth={2} />
                  {chuva}%
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
