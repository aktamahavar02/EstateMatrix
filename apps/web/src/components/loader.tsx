import { Progress } from "@niveshghar/ui/components/progress";
import { Spinner } from "@niveshghar/ui/components/spinner";

export default function Loader() {
  return (
    <div role="status" className="flex h-full flex-col items-center justify-center gap-3 pt-8">
      <Spinner />
      <Progress value={null} aria-label="Loading" className="w-32" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
