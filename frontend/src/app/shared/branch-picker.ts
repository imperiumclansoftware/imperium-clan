import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiBranchBadge, UiCheckbox } from 'ic-angular-uikit';
import { BRANCHES, BranchCode } from '../core/branches';

/** Choix de plusieurs branches (jamais un choix unique : règle de la charte), cases ui-checkbox. */
@Component({
  selector: 'app-branch-picker',
  imports: [UiCheckbox, UiBranchBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BranchPicker), multi: true },
  ],
  template: `
    <fieldset>
      <legend>{{ legend() }}</legend>
      <div class="cases">
        @for (b of branches; track b.code) {
          <ui-checkbox
            [checked]="value().includes(b.code)"
            [disabled]="disabled()"
            (changed)="toggle(b.code)"
            (focusout)="onTouched()"
          >
            <span class="choix">
              <ui-branch-badge [branch]="b.uikit" display="icon" />
              {{ b.code }} · {{ b.short }}
            </span>
          </ui-checkbox>
        }
      </div>
    </fieldset>
  `,
  styles: `
    fieldset {
      border: 0;
      margin: 0;
      padding: 0;
      min-width: 0;
      display: grid;
      gap: var(--imp-e-2);
    }
    legend {
      font-weight: 600;
      font-size: var(--imp-taille-s);
      padding: 0;
      margin-bottom: var(--imp-e-2);
    }
    .cases {
      display: flex;
      flex-wrap: wrap;
      gap: var(--imp-e-2) var(--imp-e-5);
    }
    .choix {
      display: inline-flex;
      align-items: center;
      gap: var(--imp-e-2);
    }
  `,
})
export class BranchPicker implements ControlValueAccessor {
  readonly legend = input('Branches');

  protected readonly branches = BRANCHES;
  protected readonly value = signal<BranchCode[]>([]);
  protected readonly disabled = signal(false);
  private onChange: (value: BranchCode[]) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  writeValue(value: BranchCode[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: BranchCode[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected toggle(code: BranchCode): void {
    const set = new Set(this.value());
    if (set.has(code)) {
      set.delete(code);
    } else {
      set.add(code);
    }
    const next = BRANCHES.map((b) => b.code).filter((c) => set.has(c));
    this.value.set(next);
    this.onChange(next);
  }
}
