import { CallLogDetailDrawer } from "@/pages/call-logs/components/CallLogDetailDrawer";
import { SandboxDesktopModal } from "../SandboxDesktopModal";
import { SandboxDiskUsageModal } from "../SandboxDiskUsageModal";

export function SandboxDetailModals({
  sandboxId,
  desktopOpen,
  onDesktopClose,
  diskOpen,
  onDiskClose,
  selectedCallLogId,
  onCallLogClose,
}: {
  sandboxId: string;
  desktopOpen: boolean;
  onDesktopClose: () => void;
  diskOpen: boolean;
  onDiskClose: () => void;
  selectedCallLogId: string | null;
  onCallLogClose: () => void;
}) {
  return (
    <>
      <SandboxDesktopModal
        sandboxId={sandboxId}
        open={desktopOpen}
        onClose={onDesktopClose}
      />
      <SandboxDiskUsageModal
        sandboxId={sandboxId}
        open={diskOpen}
        onClose={onDiskClose}
      />
      <CallLogDetailDrawer
        logId={selectedCallLogId}
        onClose={onCallLogClose}
      />
    </>
  );
}