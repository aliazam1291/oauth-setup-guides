import { Suspense } from "react";
import Generator from "@/components/Generator";

export const metadata = { title: "Generate an OAuth setup guide" };

export default function GeneratePage() {
  return (
    <Suspense>
      <Generator />
    </Suspense>
  );
}
