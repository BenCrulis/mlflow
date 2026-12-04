import { jest, describe, test, expect } from '@jest/globals';
import { useState } from 'react';
import type { ReactWrapper } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { MemoryRouter } from '../../../../../common/utils/RoutingUtils';
import { applyMiddleware, compose, createStore } from 'redux';
import promiseMiddleware from 'redux-promise-middleware';
import { mountWithIntl } from '@mlflow/mlflow/src/common/utils/TestUtils.enzyme';
import { EXPERIMENT_RUNS_MOCK_STORE } from '../../fixtures/experiment-runs.fixtures';
// import { SearchExperimentRunsFacetsState } from '../../models/SearchExperimentRunsFacetsState';
import { ExperimentPageViewState } from '../../models/ExperimentPageViewState';
import { experimentRunsSelector } from '../../utils/experimentRuns.selector';
import type { ExperimentViewRunsControlsActionsProps } from './ExperimentViewRunsControlsActions';
import { ExperimentViewRunsControlsActions } from './ExperimentViewRunsControlsActions';
import type { ExperimentPageSearchFacetsState } from '../../models/ExperimentPageSearchFacetsState';
import { createExperimentPageSearchFacetsState } from '../../models/ExperimentPageSearchFacetsState';
import { DesignSystemProvider } from '@databricks/design-system';
import { ExperimentPageUIStateContextProvider } from '../../contexts/ExperimentPageUIStateContext';
import { createExperimentPageUIState } from '../../models/ExperimentPageUIState';

const MOCK_EXPERIMENT = EXPERIMENT_RUNS_MOCK_STORE.entities.experimentsById['123456789'];

const MOCK_RUNS_DATA = experimentRunsSelector(EXPERIMENT_RUNS_MOCK_STORE, {
  experiments: [MOCK_EXPERIMENT],
});

const DEFAULT_VIEW_STATE = new ExperimentPageViewState();

const doMock = (
  additionalProps: Partial<ExperimentViewRunsControlsActionsProps> = {},
  setUIState: jest.Mock = jest.fn(),
) => {
  const mockUpdateSearchFacets = jest.fn();
  let currentState: any;

  const getCurrentState = () => currentState;

  const Component = () => {
    const [searchFacetsState, setSearchFacetsState] = useState<ExperimentPageSearchFacetsState>(
      createExperimentPageSearchFacetsState(),
    );

    currentState = searchFacetsState;

    const props: ExperimentViewRunsControlsActionsProps = {
      runsData: MOCK_RUNS_DATA,
      searchFacetsState,
      viewState: DEFAULT_VIEW_STATE,
      refreshRuns: jest.fn(),
      ...additionalProps,
    };
    return (
      <Provider
        store={createStore((s) => s as any, EXPERIMENT_RUNS_MOCK_STORE, compose(applyMiddleware(promiseMiddleware())))}
      >
        <DesignSystemProvider>
          <MemoryRouter>
            <IntlProvider locale="en">
              <ExperimentPageUIStateContextProvider setUIState={setUIState}>
                <ExperimentViewRunsControlsActions {...props} />
              </ExperimentPageUIStateContextProvider>
            </IntlProvider>
          </MemoryRouter>
        </DesignSystemProvider>
      </Provider>
    );
  };
  return {
    wrapper: mountWithIntl(<Component />),
    mockUpdateSearchFacets,
    getCurrentState,
    setUIState,
  };
};

// @ts-expect-error TS(2709): Cannot use namespace 'ReactWrapper' as a type.
const getActionButtons = (wrapper: ReactWrapper) => {
  const deleteButton = wrapper.find("button[data-testid='runs-delete-button']");
  const compareButton = wrapper.find("button[data-testid='runs-compare-button']");
  const renameButton = wrapper.find("button[data-testid='run-rename-button']");
  return { deleteButton, compareButton, renameButton };
};

describe('ExperimentViewRunsControlsFilters', () => {
  test('should render with given search facets model properly', () => {
    const { wrapper } = doMock();
    expect(wrapper).toBeTruthy();
  });

  test('should enable delete buttons when there is single row selected', () => {
    const { wrapper } = doMock({
      viewState: {
        runsSelected: { '123': true },
        hiddenChildRunsSelected: {},
        columnSelectorVisible: false,
        previewPaneVisible: false,
        artifactViewState: {},
      },
    });

    const { deleteButton, compareButton, renameButton } = getActionButtons(wrapper);

    // All buttons should be visible
    expect(deleteButton.length).toBe(1);
    expect(compareButton.length).toBe(1);
    expect(renameButton.length).toBe(1);

    // Only compare button should be disabled
    expect(deleteButton.getDOMNode().getAttribute('disabled')).toBeNull();
    expect(compareButton.getDOMNode().getAttribute('disabled')).not.toBeNull();
    expect(renameButton.getDOMNode().getAttribute('disabled')).toBeNull();
  });

  test('should enable delete and compare buttons when there are multiple rows selected', () => {
    const { wrapper } = doMock({
      viewState: {
        runsSelected: { '123': true, '321': true },
        hiddenChildRunsSelected: {},
        columnSelectorVisible: false,
        previewPaneVisible: false,
        artifactViewState: {},
      },
    });

    const { deleteButton, compareButton, renameButton } = getActionButtons(wrapper);

    // All buttons should be visible
    expect(deleteButton.length).toBe(1);
    expect(compareButton.length).toBe(1);
    expect(renameButton.length).toBe(1);

    // Only rename button should be disabled
    expect(deleteButton.getDOMNode().getAttribute('disabled')).toBeNull();
    expect(compareButton.getDOMNode().getAttribute('disabled')).toBeNull();
    expect(renameButton.getDOMNode().getAttribute('disabled')).not.toBeNull();
  });

  test('should enable rename button when necessary', () => {
    const { wrapper } = doMock({
      viewState: {
        runsSelected: { '123': true },
        hiddenChildRunsSelected: {},
        columnSelectorVisible: false,
        previewPaneVisible: false,
        artifactViewState: {},
      },
    });

    const deleteButton = wrapper.find("button[data-testid='run-rename-button']");
    expect(deleteButton.getDOMNode().getAttribute('disabled')).toBeNull();
  });

  test('should disable rename button when necessary', () => {
    const { wrapper } = doMock({
      viewState: {
        runsSelected: { '123': true, '321': true },
        hiddenChildRunsSelected: {},
        columnSelectorVisible: false,
        previewPaneVisible: false,
        artifactViewState: {},
      },
    });

    const deleteButton = wrapper.find("button[data-testid='run-rename-button']");
    expect(deleteButton.getDOMNode().getAttribute('disabled')).not.toBeNull();
  });

  test('should pin and unpin selected runs via the Pin button', () => {
    const setUIState = jest.fn();
    const { wrapper } = doMock(
      {
        viewState: {
          runsSelected: { '123': true, '321': true },
          hiddenChildRunsSelected: {},
          columnSelectorVisible: false,
          previewPaneVisible: false,
          artifactViewState: {},
        },
        runsPinned: ['123'],
      },
      setUIState,
    );

    const pinButton = wrapper.find("button[data-testid='runs-pin-button']");
    expect(pinButton.text()).toContain('Pin');
    pinButton.simulate('click');

    expect(setUIState).toHaveBeenCalledTimes(1);
    const pinnedState = (setUIState.mock.calls[0][0] as any)({
      ...createExperimentPageUIState(),
      runsPinned: ['123'],
    });
    expect(pinnedState.runsPinned).toEqual(['123', '321']);

    const setUIStateUnpin = jest.fn();
    const { wrapper: unpinWrapper } = doMock(
      {
        viewState: {
          runsSelected: { '123': true, '321': true },
          hiddenChildRunsSelected: {},
          columnSelectorVisible: false,
          previewPaneVisible: false,
          artifactViewState: {},
        },
        runsPinned: ['123', '321'],
      },
      setUIStateUnpin,
    );

    const unpinButton = unpinWrapper.find("button[data-testid='runs-pin-button']");
    expect(unpinButton.text()).toContain('Unpin');
    unpinButton.simulate('click');

    const unpinnedState = (setUIStateUnpin.mock.calls[0][0] as any)({
      ...createExperimentPageUIState(),
      runsPinned: ['123', '321', '999'],
    });
    expect(unpinnedState.runsPinned).toEqual(['999']);
  });
});
