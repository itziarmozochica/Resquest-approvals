import figma, { html } from '@figma/code-connect/html';

figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/B2B.components?node-id=303-86', {
  props: {
    label: figma.boolean('showLabel', {
      true: figma.nestedProps('label', {
        text: figma.string('label'),
      }),
      false: { text: undefined },
    }),
    showLabel: figma.boolean('showLabel', {
      true: 'true',
      false: undefined,
    }),
    placeholder: figma.string('placeholder'),
    action: figma.nestedProps('action', {
      label: figma.string('label'),
    }),
    message: figma.boolean('showFooter', {
      true: figma.nestedProps('message', {
        hint: figma.enum('sentiment', { neutral: figma.string('message') }),
        errorMessage: figma.enum('sentiment', { danger: figma.string('message') }),
      }),
      false: { hint: undefined, errorMessage: undefined },
    }),
    disabled: figma.enum('state', {
      disabled: 'true',
    }),
    hasError: figma.enum('state', {
      error: 'true',
    }),
    files: figma.enum('state', {
      filled: html`[files]="[{ name: 'Image_name.jpg', sizeInBytes: 2097152 }]" (fileRemoved)="onFileRemoved($event)"`,
      uploading: html`[files]="[{ name: 'gallery-1.jpg', status: 'queued' }, { name: 'gallery-2.jpg', status: 'uploading', progress: 45 }, {
      name: 'gallery-3.jpg', status: 'failed', errorMessage: 'Upload failed' }]" (uploadCancelled)="onUploadCancelled($event)"
      (uploadRetried)="onUploadRetried($event)" (fileRemoved)="onFileRemoved($event)"`,
    }),
  },
  example: ({ label, showLabel, placeholder, action, disabled, hasError, message, files }) =>
    html`<ignt-file-upload
      label="${label.text}"
      [showLabel]="${showLabel}"
      placeholder="${placeholder}"
      actionLabel="${action.label}"
      hint="${message.hint}"
      errorMessage="${message.errorMessage}"
      [hasError]="${hasError}"
      [disabled]="${disabled}"
      ${files}
      (filesSelected)="onFilesSelected($event)"
    />`,
  imports: ["import { IgntFileUploadComponent } from '@ignite/common/file-upload'"],
});
