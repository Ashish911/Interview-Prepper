import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** Choose an option in the Question on screen. */
export async function answer(user: UserEvent, option: string) {
  await user.click(screen.getByRole('button', { name: option }))
}

/** Move past the answered Question (to the next one, or to the score). */
export async function next(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: /Next Question|See your score/ }))
}

/** Answer each Question in turn with the given options, ending on the score. */
export async function answerAll(user: UserEvent, options: string[]) {
  for (const option of options) {
    await answer(user, option)
    await next(user)
  }
}

/** The prompt of the Question on screen. */
export const currentPrompt = () =>
  within(screen.getByRole('main')).getByRole('heading', { level: 2 }).textContent
