import type { DialogOptions } from 'naive-ui'

const cancelButtonClass = 'dialog-cancel-button'

// Defaults for confirmation dialogs, where the cancel button is "positive"
// and the action "negative":
// - Focuses cancel instead of the action, so a stray key press can't confirm
// - Shows a loading action button until an async action has finished
export const confirmDialogOptions = (options: DialogOptions): DialogOptions => {
  // Keep keys from re-triggering the opening button while the dialog animates in
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }

  const negativeButtonProps = reactive({
    ...options.negativeButtonProps,
    loading: false
  })
  const positiveButtonProps = reactive({
    ...options.positiveButtonProps,
    class: cancelButtonClass,
    disabled: false
  })

  return {
    ...options,
    autoFocus: false,
    negativeButtonProps,
    positiveButtonProps,
    onNegativeClick: async (event) => {
      negativeButtonProps.loading = true
      positiveButtonProps.disabled = true
      try {
        // The dialog stays open until the action has finished
        return await options.onNegativeClick?.(event)
      } finally {
        negativeButtonProps.loading = false
        positiveButtonProps.disabled = false
      }
    },
    onAfterEnter: () => {
      document.querySelector<HTMLElement>(`.${cancelButtonClass}`)?.focus()
      options.onAfterEnter?.()
    }
  }
}
