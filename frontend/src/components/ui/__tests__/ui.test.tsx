import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { NotFoundPage } from '../../../pages/NotFoundPage'
import { Navbar } from '../../layout/Navbar'
import { Button } from '../Button'
import { ConfirmModal } from '../ConfirmModal'
import { EmptyState } from '../EmptyState'
import { ErrorState } from '../ErrorState'
import { Pagination } from '../Pagination'
import { ToastProvider, useToast } from '../ToastContext'

function ToastTrigger() {
  const { showToast } = useToast()
  return (
    <button type="button" onClick={() => showToast('Booking saved!', 'success')}>
      Trigger Toast
    </button>
  )
}

describe('Reusable UI & Layout Foundation Components', () => {
  it('renders Button and handles loading state', () => {
    render(<Button isLoading>Save Event</Button>)
    const btn = screen.getByRole('button', { name: /save event/i })
    expect(btn).toBeDisabled()
  })

  it('renders EmptyState with title, description, and optional action', async () => {
    const user = userEvent.setup()
    const onAction = vi.fn()
    render(
      <EmptyState
        title="No events found"
        description="Try adjusting your filters."
        actionLabel="Reset filters"
        onAction={onAction}
      />
    )

    expect(screen.getByText('No events found')).toBeInTheDocument()
    expect(screen.getByText('Try adjusting your filters.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reset filters' }))
    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('renders ErrorState and triggers retry callback', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<ErrorState message="Failed to load events" onRetry={onRetry} />)

    expect(screen.getByText('Failed to load events')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /try again/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('renders Pagination and handles page navigation boundaries', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />)

    expect(
      screen.getByText((_, node) => node?.tagName === 'P' && node.textContent === 'Page 1 of 3')
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /next/i }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('renders ConfirmModal when open and handles confirm/cancel', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(
      <ConfirmModal
        isOpen
        title="Cancel booking?"
        description="Your seats will be released."
        confirmLabel="Confirm Cancel"
        onConfirm={onConfirm}
        onClose={onClose}
      />
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm Cancel' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows toast notifications via ToastProvider', async () => {
    const user = userEvent.setup()
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Trigger Toast' }))
    expect(screen.getByText('Booking saved!')).toBeInTheDocument()
  })

  it('renders Navbar with navigation links', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    )

    expect(screen.getByText('EventPass')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /discover events/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('renders NotFoundPage with link back home', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    )

    expect(screen.getByText('404')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/')
  })
})
