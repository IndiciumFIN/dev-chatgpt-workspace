import { createFileRoute } from "@tanstack/react-router";
import { VilaHub } from "@/components/vila/vila-hub";
export const Route = createFileRoute("/kids/colorir")({
  component: () => <VilaHub section="colorir" />,
  head: () => ({ meta: [{ title: "Colorir · Vila do Cuidado" }, { name: "robots", content: "noindex, nofollow" }] }),
});
