import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';

import { IgntDialogService } from '@ignite/common/dialog';
import { IgntEmojiPickerComponent } from '@ignite/common/emoji-picker';
import { IgntIconComponent } from '@ignite/icon';
import { MockComponents, MockProvider } from 'ng-mocks';
import { Subject } from 'rxjs';

import { IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL } from '../../models/constants/rich-text-editor-presets.const';
import type { IgntRichTextEditorLinkModalResult } from '../../models/rich-text-editor-link-modal-result.model';
import { getTiptapExportHtml } from '../../utils/html.util';
import { IgntRichTextEditorToolbarComponent } from '../rich-text-editor-toolbar/rich-text-editor-toolbar.component';
import { afterNextRenderCallbacks, resetRichTextEditorMocks } from './mocks/tiptap-editor.mock';
import { IgntRichTextEditorComponent } from './rich-text-editor.component';

export interface IgntRichTextEditorTestContext {
  fixture: ComponentFixture<IgntRichTextEditorComponent>;
  mockDialogClosed$: Subject<IgntRichTextEditorLinkModalResult | undefined>;
  mockGetTiptapExportHtml: jest.MockedFunction<typeof getTiptapExportHtml>;
  mockOpenModal: jest.MockedFunction<IgntDialogService['openModal']>;
}

export const flushAfterNextRender = (): void => {
  const callbacks = [...afterNextRenderCallbacks];
  afterNextRenderCallbacks.length = 0;
  callbacks.forEach((callback: () => void) => {
    callback();
  });
};

export const setupRichTextEditorTest = async (): Promise<IgntRichTextEditorTestContext> => {
  resetRichTextEditorMocks();

  const mockGetTiptapExportHtml = getTiptapExportHtml as jest.MockedFunction<typeof getTiptapExportHtml>;
  mockGetTiptapExportHtml.mockClear();
  mockGetTiptapExportHtml.mockReturnValue('<p>initial</p>');

  const mockDialogClosed$ = new Subject<IgntRichTextEditorLinkModalResult | undefined>();
  const mockOpenModal = jest.fn(() => ({
    closed$: mockDialogClosed$.asObservable(),
  })) as unknown as jest.MockedFunction<IgntDialogService['openModal']>;

  await TestBed.configureTestingModule({
    imports: [IgntRichTextEditorComponent, FormsModule],
    providers: [MockProvider(IgntDialogService, { openModal: mockOpenModal })],
  })
    .overrideComponent(IgntRichTextEditorToolbarComponent, {
      set: {
        imports: [...MockComponents(IgntIconComponent)],
      },
    })
    .overrideComponent(IgntRichTextEditorComponent, {
      add: { imports: [...MockComponents(IgntEmojiPickerComponent)] },
      remove: { imports: [IgntEmojiPickerComponent] },
    })
    .compileComponents();

  const fixture = TestBed.createComponent(IgntRichTextEditorComponent);
  fixture.componentRef.setInput('features', IGNT_RICH_TEXT_EDITOR_PRESET_MINIMAL);

  return {
    fixture,
    mockDialogClosed$,
    mockGetTiptapExportHtml,
    mockOpenModal,
  };
};
