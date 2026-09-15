import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export type BusinessSelectTone = 'gold' | 'blue' | 'green' | 'red'

export interface BusinessSelectOption<Value extends string> {
  value: Value
  label: string
  tone?: BusinessSelectTone
}

export const BUSINESS_PAGE_SIZE_OPTIONS = [
  { value: '5', label: '5' },
  { value: '10', label: '10' },
  { value: '20', label: '20' },
] as const

interface BusinessSelectProps<Value extends string> {
  id: string
  labelId: string
  value: Value
  options: readonly BusinessSelectOption<Value>[]
  onChange: (value: Value) => void
  disabled?: boolean
  placement?: 'top' | 'bottom'
}

function BusinessSelect<Value extends string>({
  id,
  labelId,
  value,
  options,
  onChange,
  disabled = false,
  placement = 'bottom',
}: BusinessSelectProps<Value>) {
  const [isOpen, setIsOpen] = useState(false)
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value))
  const [activeIndex, setActiveIndex] = useState(selectedIndex)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listboxId = `${id}-listbox`
  const valueId = `${id}-value`
  const selectedOption = options[selectedIndex]

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [isOpen])

  useEffect(() => {
    if (disabled) {
      setIsOpen(false)
    }
  }, [disabled])

  const open = () => {
    if (disabled || options.length === 0) {
      return
    }

    setActiveIndex(selectedIndex)
    setIsOpen(true)
  }

  const close = () => {
    setIsOpen(false)
  }

  const selectOption = (index: number) => {
    const option = options[index]

    if (!option) {
      return
    }

    onChange(option.value)
    setActiveIndex(index)
    close()
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  const moveActiveOption = (offset: number) => {
    if (options.length === 0) {
      return
    }

    setActiveIndex((currentIndex) => (
      (currentIndex + offset + options.length) % options.length
    ))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (isOpen) {
          moveActiveOption(1)
        } else {
          open()
        }
        break
      case 'ArrowUp':
        event.preventDefault()
        if (isOpen) {
          moveActiveOption(-1)
        } else {
          open()
        }
        break
      case 'Home':
        if (isOpen) {
          event.preventDefault()
          setActiveIndex(0)
        }
        break
      case 'End':
        if (isOpen) {
          event.preventDefault()
          setActiveIndex(Math.max(0, options.length - 1))
        }
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (isOpen) {
          selectOption(activeIndex)
        } else {
          open()
        }
        break
      case 'Escape':
        if (isOpen) {
          event.preventDefault()
          close()
        }
        break
      case 'Tab':
        close()
        break
      default:
        break
    }
  }

  return (
    <div
      ref={rootRef}
      className="admin-select-control admin-select-control--custom"
      data-open={isOpen || undefined}
      data-disabled={disabled || undefined}
    >
      <button
        ref={triggerRef}
        id={id}
        className="admin-select-control__trigger"
        type="button"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-labelledby={`${labelId} ${valueId}`}
        aria-activedescendant={isOpen ? `${id}-option-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            close()
          } else {
            open()
          }
        }}
        onKeyDown={handleKeyDown}
      >
        <span id={valueId} className="admin-select-control__value">
          {selectedOption?.tone && (
            <span
              className={`admin-select-control__tone admin-select-control__tone--${selectedOption.tone}`}
              aria-hidden="true"
            />
          )}
          <span>{selectedOption?.label ?? value}</span>
        </span>
        <ChevronDown className="admin-select-control__chevron" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          className={`admin-select-control__listbox admin-select-control__listbox--${placement}`}
          role="listbox"
          aria-labelledby={labelId}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value
            const isActive = index === activeIndex

            return (
              <button
                key={option.value}
                id={`${id}-option-${index}`}
                className="admin-select-control__option"
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={isSelected}
                data-active={isActive || undefined}
                onPointerMove={() => setActiveIndex(index)}
                onClick={() => selectOption(index)}
              >
                <span className="admin-select-control__option-label">
                  {option.tone && (
                    <span
                      className={`admin-select-control__tone admin-select-control__tone--${option.tone}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{option.label}</span>
                </span>
                <Check aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default BusinessSelect
