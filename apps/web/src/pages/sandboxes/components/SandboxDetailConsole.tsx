import { SandboxDetailModals } from "./sandbox-detail/SandboxDetailModals";
import { SandboxDetailPageHeader } from "./sandbox-detail/SandboxDetailPageHeader";
import { SandboxDetailSectionNav } from "./sandbox-detail/SandboxDetailSectionNav";
import { SandboxDetailToolbar } from "./sandbox-detail/SandboxDetailToolbar";
import { sdcAlert, sdcRoot } from "./sandbox-detail/styles";
import type { SectionKey } from "./sandbox-detail/types";
import { useSandboxDetailConsole } from "./sandbox-detail/useSandboxDetailConsole";
import { SandboxDetailBasicSection } from "./sandbox-detail/sections/SandboxDetailBasicSection";
import { SandboxDetailCallLogsSection } from "./sandbox-detail/sections/SandboxDetailCallLogsSection";
import { SandboxDetailCommandSection } from "./sandbox-detail/sections/SandboxDetailCommandSection";
import { SandboxDetailConfigMapSection } from "./sandbox-detail/sections/SandboxDetailConfigMapSection";
import { SandboxDetailDiagnoseSection } from "./sandbox-detail/sections/SandboxDetailDiagnoseSection";
import { SandboxDetailEnvSection } from "./sandbox-detail/sections/SandboxDetailEnvSection";
import { SandboxDetailImageSection } from "./sandbox-detail/sections/SandboxDetailImageSection";
import { SandboxDetailNetworkSection } from "./sandbox-detail/sections/SandboxDetailNetworkSection";
import { SandboxDetailResourcesSection } from "./sandbox-detail/sections/SandboxDetailResourcesSection";
import { SandboxDetailStorageSection } from "./sandbox-detail/sections/SandboxDetailStorageSection";

export type { SectionKey } from "./sandbox-detail/types";

export function SandboxDetailConsole({
  sandboxId,
  initialSection = "basic",
  onBack,
  onChanged,
}: {
  sandboxId: string;
  initialSection?: SectionKey;
  onBack: () => void;
  onChanged: () => void;
}) {
  const vm = useSandboxDetailConsole({
    sandboxId,
    initialSection,
    onBack,
    onChanged,
  });

  const {
    section,
    setSection,
    sandbox,
    resources,
    view,
    loading,
    error,
    formError,
    setFormError,
    busy,
    dirty,
    applyTemplatePending,
    tags,
    setTags,
    tagsDirtyRef,
    ports,
    setPorts,
    portsDirtyRef,
    envText,
    setEnvText,
    envDirtyRef,
    autoShutdown,
    setAutoShutdown,
    idleMinutes,
    setIdleMinutes,
    resourcesDirtyRef,
    idleDirtyRef,
    setResources,
    templateName,
    templateDescription,
    logs,
    nowMs,
    storageUsedByPath,
    storageUsageLoading,
    storageUsageHint,
    callLogs,
    callLogsTotal,
    callLogsLoading,
    callLogsError,
    setSelectedCallLogId,
    ideOpening,
    desktopOpen,
    setDesktopOpen,
    diskOpen,
    setDiskOpen,
    selectedCallLogId,
    save,
    syncFromTemplate,
    stopSandbox,
    resumeSandbox,
    openIde,
    confirmDelete,
    sandboxId: sid,
  } = vm;

  if (loading && !sandbox) {
    return (
      <div className="flex min-h-[240px] items-center justify-center text-[13px] text-console-muted">
        加载中…
      </div>
    );
  }

  if (error && !sandbox) {
    return (
      <div className={sdcRoot}>
        <SandboxDetailPageHeader onBack={onBack} error={error} />
      </div>
    );
  }

  if (!sandbox || !resources || !view) return null;

  const title = sandbox.name?.trim() || sandbox.id;
  const canStop = sandbox.state === "running" || sandbox.state === "starting";
  const canResume = sandbox.state === "stopped" || sandbox.state === "error";
  const canUseDiagnose = sandbox.state === "running";
  const actionsDisabled = busy !== null;
  const clearFormError = () => setFormError("");

  return (
    <div className={sdcRoot}>
      <SandboxDetailPageHeader onBack={onBack} />

      <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] items-start gap-4 max-[960px]:grid-cols-1">
        <SandboxDetailSectionNav
          section={section}
          onSectionChange={setSection}
        />

        <div className="min-w-0 px-0 pt-1 pb-6">
          {formError ? <div className={sdcAlert}>{formError}</div> : null}

          <SandboxDetailToolbar
            sandbox={sandbox}
            title={title}
            dirty={dirty}
            busy={busy}
            actionsDisabled={actionsDisabled}
            canStop={canStop}
            canResume={canResume}
            onSyncFromTemplate={() => void syncFromTemplate()}
            onStop={() => void stopSandbox()}
            onResume={() => void resumeSandbox()}
            onSave={() => void save()}
            onConfirmDelete={confirmDelete}
          />

          {section === "basic" ? (
            <SandboxDetailBasicSection
              sandbox={sandbox}
              templateName={templateName}
              templateDescription={templateDescription}
              tags={tags}
              logs={logs}
              nowMs={nowMs}
              actionsDisabled={actionsDisabled}
              tagsDirtyRef={tagsDirtyRef}
              onTagsChange={setTags}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "image" ? (
            <SandboxDetailImageSection
              view={view}
              applyTemplatePending={applyTemplatePending}
            />
          ) : null}

          {section === "command" ? (
            <SandboxDetailCommandSection view={view} />
          ) : null}

          {section === "resources" ? (
            <SandboxDetailResourcesSection
              sandbox={sandbox}
              resources={resources}
              autoShutdown={autoShutdown}
              idleMinutes={idleMinutes}
              actionsDisabled={actionsDisabled}
              resourcesDirtyRef={resourcesDirtyRef}
              idleDirtyRef={idleDirtyRef}
              setResources={setResources}
              setAutoShutdown={setAutoShutdown}
              setIdleMinutes={setIdleMinutes}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "network" ? (
            <SandboxDetailNetworkSection
              ports={ports}
              actionsDisabled={actionsDisabled}
              portsDirtyRef={portsDirtyRef}
              setPorts={setPorts}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "storage" ? (
            <SandboxDetailStorageSection
              view={view}
              storageUsedByPath={storageUsedByPath}
              storageUsageLoading={storageUsageLoading}
              storageUsageHint={storageUsageHint}
            />
          ) : null}

          {section === "configMap" ? (
            <SandboxDetailConfigMapSection view={view} />
          ) : null}

          {section === "env" ? (
            <SandboxDetailEnvSection
              envText={envText}
              actionsDisabled={actionsDisabled}
              envDirtyRef={envDirtyRef}
              setEnvText={setEnvText}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "callLogs" ? (
            <SandboxDetailCallLogsSection
              callLogs={callLogs}
              callLogsTotal={callLogsTotal}
              callLogsLoading={callLogsLoading}
              callLogsError={callLogsError}
              onSelectCallLog={setSelectedCallLogId}
            />
          ) : null}

          {section === "diagnose" ? (
            <SandboxDetailDiagnoseSection
              sandbox={sandbox}
              canUseDiagnose={canUseDiagnose}
              actionsDisabled={actionsDisabled}
              ideOpening={ideOpening}
              onOpenDesktop={() => setDesktopOpen(true)}
              onOpenIde={() => void openIde()}
              onOpenDiskCheck={() => setDiskOpen(true)}
            />
          ) : null}
        </div>
      </div>

      <SandboxDetailModals
        sandboxId={sid}
        desktopOpen={desktopOpen}
        onDesktopClose={() => setDesktopOpen(false)}
        diskOpen={diskOpen}
        onDiskClose={() => setDiskOpen(false)}
        selectedCallLogId={selectedCallLogId}
        onCallLogClose={() => setSelectedCallLogId(null)}
      />
    </div>
  );
}