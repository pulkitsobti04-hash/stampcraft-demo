"use client";

import dynamic from "next/dynamic";
import { DesignerSkeleton } from "@/components/LoadingSkeletons";

const DesignerWorkspace = dynamic(
  () =>
    import("@/components/DesignerWorkspace").then((m) => m.DesignerWorkspace),
  {
    ssr: false,
    loading: () => <DesignerSkeleton />,
  }
);

export function DesignerClientLoader() {
  return <DesignerWorkspace />;
}
