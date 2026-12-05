import { createFileRoute } from "@tanstack/react-router";
import { VilaHub } from "@/components/vila/vila-hub";
export const Route = createFileRoute("/kids/jogos")({
  component: () => <VilaHub section="jogos" />,
  head: () => ({ meta: [{ title: "Jogos · Vila do Cuidado" }, { name: "robots", content: "noindex, nofollow" }] }),
});
