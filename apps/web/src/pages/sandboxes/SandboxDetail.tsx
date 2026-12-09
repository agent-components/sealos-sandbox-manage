import { Modals } from "./sandbox-detail/Modals";
import { PageHeader } from "./sandbox-detail/PageHeader";
import { SectionNav } from "./sandbox-detail/SectionNav";
import { Toolbar } from "./sandbox-detail/Toolbar";
import { sdcAlert, sdcRoot } from "./sandbox-detail/styles";
import type { SectionKey } from "./sandbox-detail/types";
import { useSandboxDetail } from "./sandbox-detail/useSandboxDetail";
import { BasicSection } from "./sandbox-detail/sections/BasicSection";
import { CallLogsSection } from "./sandbox-detail/sections/CallLogsSection";
import { CommandSection } from "./sandbox-detail/sections/CommandSection";
import { ConfigMapSection } from "./sandbox-detail/sections/ConfigMapSection";
import { DiagnoseSection } from "./sandbox-detail/sections/DiagnoseSection";
import { EnvSection } from "./sandbox-detail/sections/EnvSection";
import { ImageSection } from "./sandbox-detail/sections/ImageSection";
import { NetworkSection } from "./sandbox-detail/sections/NetworkSection";
import { ResourcesSection } from "./sandbox-detail/sections/ResourcesSection";
import { StorageSection } from "./sandbox-detail/sections/StorageSection";

export type { SectionKey } from "./sandbox-detail/types";

export function SandboxDetail({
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
  const vm = useSandboxDetail({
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
        <PageHeader onBack={onBack} error={error} />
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
      <PageHeader onBack={onBack} />

      <div className="grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] content-start items-start gap-4 max-[960px]:grid-cols-1">
        <SectionNav
          section={section}
          onSectionChange={setSection}
        />

        <div className="min-w-0 px-0 pt-1 pb-6">
          {formError ? <div className={sdcAlert}>{formError}</div> : null}

          <Toolbar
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
            <BasicSection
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
            <ImageSection
              view={view}
              applyTemplatePending={applyTemplatePending}
            />
          ) : null}

          {section === "command" ? (
            <CommandSection view={view} />
          ) : null}

          {section === "resources" ? (
            <ResourcesSection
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
            <NetworkSection
              ports={ports}
              actionsDisabled={actionsDisabled}
              portsDirtyRef={portsDirtyRef}
              setPorts={setPorts}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "storage" ? (
            <StorageSection
              view={view}
              storageUsedByPath={storageUsedByPath}
              storageUsageLoading={storageUsageLoading}
              storageUsageHint={storageUsageHint}
            />
          ) : null}

          {section === "configMap" ? (
            <ConfigMapSection view={view} />
          ) : null}

          {section === "env" ? (
            <EnvSection
              envText={envText}
              actionsDisabled={actionsDisabled}
              envDirtyRef={envDirtyRef}
              setEnvText={setEnvText}
              onClearFormError={clearFormError}
            />
          ) : null}

          {section === "callLogs" ? (
            <CallLogsSection
              callLogs={callLogs}
              callLogsTotal={callLogsTotal}
              callLogsLoading={callLogsLoading}
              callLogsError={callLogsError}
              onSelectCallLog={setSelectedCallLogId}
            />
          ) : null}

          {section === "diagnose" ? (
            <DiagnoseSection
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

      <Modals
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