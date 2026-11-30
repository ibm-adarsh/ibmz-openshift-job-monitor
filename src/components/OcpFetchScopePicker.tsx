import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import {
  Button,
  Flex,
  FlexItem,
  MenuToggle,
  Select,
  SelectList,
  SelectOption,
  Tooltip,
  type MenuToggleElement,
} from "@patternfly/react-core";
import { DEFAULT_FETCH_VERSION_COUNT } from "../data/inventory";

interface OcpFetchScopePickerProps {
  /** All OCP versions present in inventory (newest first). */
  availableVersions: string[];
  /** Versions currently included in the live Sippy fetch. */
  selectedVersions: string[];
  onChange: (versions: string[]) => void;
  onPullAll: () => void;
  disabled?: boolean;
}

function scopeLabel(selected: string[], all: string[]): string {
  if (selected.length === 0) return "None";
  if (selected.length === all.length) return "All versions";
  const sorted = all.filter((v) => selected.includes(v));
  if (
    selected.length === DEFAULT_FETCH_VERSION_COUNT &&
    sorted.length === DEFAULT_FETCH_VERSION_COUNT &&
    sorted.every((v, i) => v === all[i])
  ) {
    return `Top ${DEFAULT_FETCH_VERSION_COUNT} (${sorted[0]}–${sorted[sorted.length - 1]})`;
  }
  if (sorted.length <= 2) return sorted.map((v) => `OCP ${v}`).join(", ");
  return `${sorted.length} versions (${sorted[0]}–${sorted[sorted.length - 1]})`;
}

/**
 * Right-side control: multi-select which OCP versions to hydrate from Sippy,
 * plus a one-click "Pull all versions" (full inventory — 100+ calls).
 */
export function OcpFetchScopePicker({
  availableVersions,
  selectedVersions,
  onChange,
  onPullAll,
  disabled,
}: OcpFetchScopePickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(selectedVersions);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    if (!open) setDraft(selectedVersions);
  }, [selectedVersions, open]);

  const allSelected = selectedVersions.length === availableVersions.length;
  const label = useMemo(
    () => scopeLabel(selectedVersions, availableVersions),
    [selectedVersions, availableVersions],
  );

  const commitDraft = () => {
    const ordered = availableVersions.filter((v) => draftRef.current.includes(v));
    const same =
      ordered.length === selectedVersions.length &&
      ordered.every((v, i) => v === selectedVersions[i]);
    if (!same) onChange(ordered);
  };

  const toggleVersion = (version: string) => {
    setDraft((prev) => {
      if (prev.includes(version)) return prev.filter((v) => v !== version);
      return [...prev, version];
    });
  };

  return (
    <Flex
      alignItems={{ default: "alignItemsCenter" }}
      gap={{ default: "gapSm" }}
      flexWrap={{ default: "wrap" }}
      className="ibmz-ocp-fetch-scope"
    >
      <FlexItem>
        <span className="ibmz-history-strip-label">Load OCP:</span>
      </FlexItem>
      <FlexItem>
        <Select
          id="ocp-fetch-scope-select"
          isOpen={open}
          selected={draft}
          onSelect={(_e, value) => toggleVersion(String(value))}
          onOpenChange={(nextOpen) => {
            if (open && !nextOpen) commitDraft();
            setOpen(nextOpen);
          }}
          toggle={(toggleRef: Ref<MenuToggleElement>) => (
            <MenuToggle
              ref={toggleRef}
              onClick={() => setOpen((wasOpen) => !wasOpen)}
              isExpanded={open}
              isDisabled={disabled}
              style={{ minWidth: 220 }}
              aria-label="OCP versions to load from Sippy"
            >
              {label}
            </MenuToggle>
          )}
        >
          <SelectList>
            {availableVersions.map((v, idx) => (
              <SelectOption
                key={v}
                value={v}
                hasCheckbox
                isSelected={draft.includes(v)}
                description={idx < DEFAULT_FETCH_VERSION_COUNT ? "Included in default top 5" : undefined}
              >
                OCP {v}
              </SelectOption>
            ))}
          </SelectList>
        </Select>
      </FlexItem>
      <FlexItem>
        <Tooltip content="Fetch Sippy history for every monitored OCP version in inventory (100+ API calls). On load, the newest 5 inventory versions are selected automatically — no manual pick required.">
          <Button
            variant="secondary"
            size="sm"
            onClick={onPullAll}
            isDisabled={disabled || allSelected}
          >
            Pull all versions
          </Button>
        </Tooltip>
      </FlexItem>
    </Flex>
  );
}
