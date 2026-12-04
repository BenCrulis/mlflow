import { useDesignSystemTheme } from '@databricks/design-system';
import type { SuppressKeyboardEventParams } from '@ag-grid-community/core';

import type { Theme } from '@emotion/react';
import React from 'react';
import { FormattedMessage, defineMessages } from 'react-intl';
import type { RunRowType } from '../../../utils/experimentPage.row-types';
import { RunRowVisibilityControl } from '../../../utils/experimentPage.row-types';
import type { RUNS_VISIBILITY_MODE } from '../../../models/ExperimentPageUIState';
import { RunVisibilityControlButton } from './RunVisibilityControlButton';
import { useExperimentViewRunsTableHeaderContext } from '../ExperimentViewRunsTableHeaderContext';

const labels = {
  visibility: {
    groups: defineMessages({
      unhide: {
        defaultMessage: 'Unhide group',
        description: 'A tooltip for the visibility icon button in the runs table next to the hidden run group',
      },
      hide: {
        defaultMessage: 'Hide group',
        description: 'A tooltip for the visibility icon button in the runs table next to the visible run group',
      },
    }),
    runs: defineMessages({
      unhide: {
        defaultMessage: 'Unhide run',
        description: 'A tooltip for the visibility icon button in the runs table next to the hidden run',
      },
      hide: {
        defaultMessage: 'Hide run',
        description: 'A tooltip for the visibility icon button in the runs table next to the visible run',
      },
    }),
  },
};

export const RowActionsCellRenderer = React.memo(
  // eslint-disable-next-line react-component-name/react-component-name -- TODO(FEINF-4716)
  (props: {
    data: RunRowType;
    value: { pinned: boolean; hidden: boolean };
    onTogglePin: (runUuid: string) => void;
    onToggleVisibility: (runUuidOrToggle: string | RUNS_VISIBILITY_MODE, runUuid?: string) => void;
  }) => {
    const { theme } = useDesignSystemTheme();
    const { useGroupedValuesInCharts } = useExperimentViewRunsTableHeaderContext();

    const { groupParentInfo, visibilityControl } = props.data;
    const isGroupRow = Boolean(groupParentInfo);
    const isVisibilityButtonDisabled = visibilityControl === RunRowVisibilityControl.Disabled;
    const { hidden } = props.value;
    const { runUuid, rowUuid } = props.data;

    // If a row is a run group, we use its rowUuid for setting visibility.
    // If this is a run, use runUuid.
    const runUuidToToggle = groupParentInfo ? rowUuid : runUuid;

    const isRowHidden = (() => {
      // If "Use grouping from the runs table in charts" option is off and we're displaying a group,
      // we should check if all runs in the group are hidden in order to determine visibility toggle.
      if (useGroupedValuesInCharts === false && groupParentInfo) {
        return Boolean(groupParentInfo.allRunsHidden);
      }

      // Otherwise, we should use the hidden flag from the row itself.
      return hidden;
    })();

    const visibilityMessageDescriptor = isGroupRow
      ? isRowHidden
        ? labels.visibility.groups.unhide
        : labels.visibility.groups.hide
      : isRowHidden
        ? labels.visibility.runs.unhide
        : labels.visibility.runs.hide;

    const isVisibilityButtonHidden = visibilityControl === RunRowVisibilityControl.Hidden;

    return (
      <div css={styles.actionsContainer}>
        <RunVisibilityControlButton
          rowHidden={isRowHidden}
          buttonHidden={isVisibilityButtonHidden}
          disabled={isVisibilityButtonDisabled}
          label={<FormattedMessage {...visibilityMessageDescriptor} />}
          onClick={props.onToggleVisibility}
          runUuid={runUuidToToggle}
          css={[
            styles.actionCheckbox(theme),
            // We show this button only in the runs compare mode
            styles.showOnlyInCompareMode,
          ]}
        />
      </div>
    );
  },
  // eslint-disable-next-line react-component-name/react-component-name -- TODO(FEINF-4716)
  (prevProps, nextProps) =>
    prevProps.value.hidden === nextProps.value.hidden &&
    prevProps.data.visibilityControl === nextProps.data.visibilityControl &&
    prevProps.data.groupParentInfo?.allRunsHidden === nextProps.data.groupParentInfo?.allRunsHidden,
);

/**
 * A utility function that enables custom keyboard navigation for the row actions cell renderer by providing
 * conditional suppression of default events.
 */
export const RowActionsCellRendererSuppressKeyboardEvents = ({ event }: SuppressKeyboardEventParams) => {
  if (
    event.key === 'Tab' &&
    event.target instanceof HTMLElement &&
    // Let's suppress the default action if the focus is on cell or on visibility toggle checkbox, allowing
    // tab to move to the next focusable element.
    (event.target.classList.contains('ag-cell') || event.target.classList.contains('is-visibility-toggle-checkbox'))
  ) {
    return true;
  }
  return false;
};

const styles = {
  actionsContainer: {
    display: 'flex',
  },
  showOnlyInCompareMode: {
    display: 'none',
    '.is-table-comparing-runs-mode &': {
      display: 'flex',
    },
  },
  actionCheckbox: (theme: Theme) => ({
    input: { width: 0, appearance: 'none' as const },
    cursor: 'pointer',
    display: 'flex',
    svg: {
      width: theme.general.iconFontSize,
      height: theme.general.iconFontSize,
      cursor: 'pointer',
    },
    '& input:checked + span svg': {
      color: theme.colors.grey500,
    },
    '& input:focus-visible + span svg': {
      color: theme.colors.grey500,
    },
  }),
};
