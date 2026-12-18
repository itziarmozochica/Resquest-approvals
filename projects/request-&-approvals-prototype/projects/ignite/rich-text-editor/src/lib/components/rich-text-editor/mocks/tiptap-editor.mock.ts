import type * as AngularCore from '@angular/core';

export const afterNextRenderCallbacks: (() => void)[] = [];

export interface MockCapturedBuildOptions {
  onImageUpload?: (editor: unknown, file: File, insertPos?: number) => void;
  onPasteDataUri?: (editor: unknown, dataUri: string) => void;
  placeholder?: () => string;
}

export interface MockCapturedEditorConfig {
  onBlur?: (payload: { event: FocusEvent }) => void;
  onFocus?: () => void;
  onSelectionUpdate?: () => void;
  onUpdate?: (payload: { editor: { storage: { characterCount: { characters: () => number } } } }) => void;
}

export interface MockCharacterCountExtensionOptions {
  limit?: number;
}

export interface MockCharacterCountExtension {
  name: 'characterCount';
  options: MockCharacterCountExtensionOptions;
}

export interface MockEditorInstance {
  destroy: jest.Mock;
  extensionManager: { extensions: MockCharacterCountExtension[] };
  isDestroyed: boolean;
  setEditable: jest.Mock;
  state: { doc: { nodeAt: jest.Mock }; selection: { from: number }; tr: object };
  view: { dispatch: jest.Mock; props: { dispatchTransaction: jest.Mock }; setProps: jest.Mock };
}

export let capturedBuildOptions: MockCapturedBuildOptions | null = null;
export let capturedEditorConfig: MockCapturedEditorConfig | null = null;
export let lastMockEditorInstance: MockEditorInstance | null = null;

export const mockApplySelectionAlign = jest.fn();
export const mockApplyTiptapEditorContent = jest.fn();
export const mockInsertUploadedImageAt = jest.fn((_editor: unknown, _url: unknown, _insertPos: unknown): number => 11);

export const mockEditorMount = jest.fn();
export const mockEditorUnmount = jest.fn();
export const mockEditorSetContent = jest.fn();
export const mockEditorGetHtml = jest.fn(() => '<p>initial</p>');
export const mockEditorViewSetProps = jest.fn();
export const mockEditorViewDispatch = jest.fn();
export const mockEditorViewDispatchTransaction = jest.fn();
export const mockCharacterCount = jest.fn(() => 0);
export const mockEditorIsActive = jest.fn((_name: string) => false);
export const mockEditorGetAttributes = jest.fn(() => ({}));

export const mockChainExtendMarkRange = jest.fn();
export const mockChainFocus = jest.fn();
export const mockChainRun = jest.fn();
export const mockChainSetLink = jest.fn();
export const mockChainUnsetLink = jest.fn();
export const mockChainToggleBold = jest.fn();
export const mockChainToggleItalic = jest.fn();
export const mockChainToggleStrike = jest.fn();
export const mockChainToggleUnderline = jest.fn();
export const mockChainToggleBulletList = jest.fn();
export const mockChainToggleOrderedList = jest.fn();
export const mockChainUnsetAllMarks = jest.fn();
export const mockChainClearNodes = jest.fn();
export const mockChainInsertContent = jest.fn();
export const mockChainUpdateAttributes = jest.fn();

export const mockChainBuilder: {
  clearNodes: jest.Mock;
  extendMarkRange: jest.Mock;
  focus: jest.Mock;
  insertContent: jest.Mock;
  run: jest.Mock;
  setImage: jest.Mock;
  setLink: jest.Mock;
  toggleBold: jest.Mock;
  toggleBulletList: jest.Mock;
  toggleItalic: jest.Mock;
  toggleOrderedList: jest.Mock;
  toggleStrike: jest.Mock;
  toggleUnderline: jest.Mock;
  unsetAllMarks: jest.Mock;
  unsetLink: jest.Mock;
  updateAttributes: jest.Mock;
} = {
  clearNodes: mockChainClearNodes,
  extendMarkRange: mockChainExtendMarkRange,
  focus: mockChainFocus,
  insertContent: mockChainInsertContent,
  run: mockChainRun,
  setImage: jest.fn(),
  setLink: mockChainSetLink,
  toggleBold: mockChainToggleBold,
  toggleBulletList: mockChainToggleBulletList,
  toggleItalic: mockChainToggleItalic,
  toggleOrderedList: mockChainToggleOrderedList,
  toggleStrike: mockChainToggleStrike,
  toggleUnderline: mockChainToggleUnderline,
  unsetAllMarks: mockChainUnsetAllMarks,
  unsetLink: mockChainUnsetLink,
  updateAttributes: mockChainUpdateAttributes,
};

mockChainBuilder.setImage.mockImplementation(() => mockChainBuilder);
mockChainExtendMarkRange.mockImplementation(() => mockChainBuilder);
mockChainFocus.mockImplementation(() => mockChainBuilder);
mockChainSetLink.mockImplementation(() => mockChainBuilder);
mockChainUnsetLink.mockImplementation(() => mockChainBuilder);
mockChainToggleBold.mockImplementation(() => mockChainBuilder);
mockChainToggleItalic.mockImplementation(() => mockChainBuilder);
mockChainToggleStrike.mockImplementation(() => mockChainBuilder);
mockChainToggleUnderline.mockImplementation(() => mockChainBuilder);
mockChainToggleBulletList.mockImplementation(() => mockChainBuilder);
mockChainToggleOrderedList.mockImplementation(() => mockChainBuilder);
mockChainUnsetAllMarks.mockImplementation(() => mockChainBuilder);
mockChainClearNodes.mockImplementation(() => mockChainBuilder);
mockChainInsertContent.mockImplementation(() => mockChainBuilder);
mockChainUpdateAttributes.mockImplementation(() => mockChainBuilder);

export const mockEditorChain = jest.fn(() => mockChainBuilder);

// Factory used by `jest.mock(...)` in spec files. Spec files invoke these
// lazily through `jest.requireActual(...)` to comply with Jest hoisting.
export const createAngularCoreMock = (): typeof AngularCore => {
  const original: typeof AngularCore = jest.requireActual('@angular/core');

  return {
    ...original,
    afterNextRender: jest.fn((callback: () => void) => {
      afterNextRenderCallbacks.push(callback);
    }) as unknown as typeof AngularCore.afterNextRender,
  };
};

export interface SelectionAlignMock {
  isSelectionAlignActive: jest.Mock<boolean>;
  applySelectionAlign: (...args: unknown[]) => void;
}

export const createSelectionAlignMock = (): SelectionAlignMock => ({
  isSelectionAlignActive: jest.fn(() => false),
  applySelectionAlign: (...args: unknown[]): void => {
    mockApplySelectionAlign(...args);
  },
});

export interface BuildExtensionsMock {
  buildExtensionsFromFeatures: jest.Mock<unknown[]>;
  isFeatureEnabled: jest.Mock<boolean, [ReadonlySet<string>, string]>;
}

export const createBuildExtensionsMock = (): BuildExtensionsMock => ({
  buildExtensionsFromFeatures: jest.fn((_features: unknown, options: MockCapturedBuildOptions | null) => {
    capturedBuildOptions = options;

    return [];
  }),
  isFeatureEnabled: jest.fn((features: ReadonlySet<string>, feature: string): boolean => features.has(feature)),
});

export interface HtmlUtilMock {
  getTiptapExportHtml: jest.Mock<string>;
  applyTiptapEditorContent: (...args: unknown[]) => void;
}

export const createHtmlUtilMock = (): HtmlUtilMock => ({
  getTiptapExportHtml: jest.fn(() => '<p>initial</p>'),
  applyTiptapEditorContent: (...args: unknown[]): void => {
    mockApplyTiptapEditorContent(...args);
  },
});

export interface InsertUploadedImageMock {
  insertUploadedImageAt: (editor: unknown, url: unknown, insertPos: unknown) => number;
}

export const createInsertUploadedImageMock = (): InsertUploadedImageMock => ({
  insertUploadedImageAt: (editor: unknown, url: unknown, insertPos: unknown): number => mockInsertUploadedImageAt(editor, url, insertPos),
});

export interface TiptapCoreMock {
  Editor: jest.Mock;
}

export const createTiptapCoreMock = (): TiptapCoreMock => {
  class MockEditor implements MockEditorInstance {
    commands = {
      setContent: mockEditorSetContent,
    };

    chain = mockEditorChain;

    destroy = jest.fn();
    extensionManager: { extensions: MockCharacterCountExtension[] } = {
      extensions: [
        {
          name: 'characterCount',
          options: {},
        },
      ],
    };
    getAttributes = mockEditorGetAttributes;
    getHTML = mockEditorGetHtml;
    isActive = mockEditorIsActive;
    isDestroyed = false;
    mount = mockEditorMount;
    setEditable = jest.fn();
    state = {
      doc: {
        nodeAt: jest.fn(),
      },
      selection: {
        from: 5,
      },
      tr: {},
    };
    unmount = mockEditorUnmount;
    view = {
      dispatch: mockEditorViewDispatch,
      props: {
        dispatchTransaction: mockEditorViewDispatchTransaction,
      },
      setProps: mockEditorViewSetProps,
    };
    storage = {
      characterCount: {
        characters: mockCharacterCount,
      },
    };

    constructor(config: MockCapturedEditorConfig) {
      capturedEditorConfig = config;
    }
  }

  return {
    Editor: jest.fn().mockImplementation((config: MockCapturedEditorConfig) => {
      const instance = new MockEditor(config);
      lastMockEditorInstance = instance;

      return instance;
    }),
  };
};

export const resetRichTextEditorMocks = (): void => {
  afterNextRenderCallbacks.length = 0;
  capturedEditorConfig = null;
  capturedBuildOptions = null;
  lastMockEditorInstance = null;
  mockEditorMount.mockClear();
  mockEditorUnmount.mockClear();
  mockEditorSetContent.mockClear();
  mockEditorGetHtml.mockClear();
  mockEditorGetHtml.mockReturnValue('<p>initial</p>');
  mockEditorViewSetProps.mockClear();
  mockEditorViewDispatch.mockClear();
  mockEditorViewDispatchTransaction.mockClear();
  mockCharacterCount.mockClear();
  mockCharacterCount.mockReturnValue(0);
  mockApplyTiptapEditorContent.mockClear();
  mockEditorIsActive.mockClear();
  mockEditorIsActive.mockReturnValue(false);
  mockEditorGetAttributes.mockClear();
  mockEditorGetAttributes.mockReturnValue({});
  mockEditorChain.mockClear();
  mockChainExtendMarkRange.mockClear();
  mockChainFocus.mockClear();
  mockChainRun.mockClear();
  mockChainSetLink.mockClear();
  mockChainUnsetLink.mockClear();
  mockChainToggleBold.mockClear();
  mockChainToggleItalic.mockClear();
  mockChainToggleStrike.mockClear();
  mockChainToggleUnderline.mockClear();
  mockChainToggleBulletList.mockClear();
  mockChainToggleOrderedList.mockClear();
  mockChainUnsetAllMarks.mockClear();
  mockChainClearNodes.mockClear();
  mockChainInsertContent.mockClear();
  mockChainUpdateAttributes.mockClear();
  mockApplySelectionAlign.mockClear();
  mockInsertUploadedImageAt.mockClear();
  mockInsertUploadedImageAt.mockReturnValue(11);
  mockChainBuilder.setImage.mockClear();
  mockChainExtendMarkRange.mockImplementation(() => mockChainBuilder);
  mockChainFocus.mockImplementation(() => mockChainBuilder);
  mockChainSetLink.mockImplementation(() => mockChainBuilder);
  mockChainUnsetLink.mockImplementation(() => mockChainBuilder);
  mockChainToggleBold.mockImplementation(() => mockChainBuilder);
  mockChainToggleItalic.mockImplementation(() => mockChainBuilder);
  mockChainToggleStrike.mockImplementation(() => mockChainBuilder);
  mockChainToggleUnderline.mockImplementation(() => mockChainBuilder);
  mockChainToggleBulletList.mockImplementation(() => mockChainBuilder);
  mockChainToggleOrderedList.mockImplementation(() => mockChainBuilder);
  mockChainUnsetAllMarks.mockImplementation(() => mockChainBuilder);
  mockChainClearNodes.mockImplementation(() => mockChainBuilder);
  mockChainInsertContent.mockImplementation(() => mockChainBuilder);
  mockChainUpdateAttributes.mockImplementation(() => mockChainBuilder);
  mockChainBuilder.setImage.mockImplementation(() => mockChainBuilder);
};
