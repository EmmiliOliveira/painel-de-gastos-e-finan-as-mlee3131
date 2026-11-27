import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ExpenseCategory, Fortnight } from '../types/finance';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (payload: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    fortnight: Fortnight;
    date: string;
    paid: boolean;
    note?: string;
  }) => void;
}

const CATEGORIES: ExpenseCategory[] = [
  'Alimentação',
  'Lazer',
  'Outros',
  'Contas Fixas',
  'Esportes',
  'Assinaturas',
  'Moradia',
  'Educação',
  'Dívidas',
];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AddTransactionModal({
  isOpen,
  onClose,
  onAdd,
}: AddTransactionModalProps) {
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Outros');
  const [fortnight, setFortnight] = useState<Fortnight>('q1');
  const [date, setDate] = useState(getTodayISO);
  const [paid, setPaid] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const normalizedAmount = amountInput.replace(/\./g, '').replace(',', '.').trim();
    const parsedAmount = Number.parseFloat(normalizedAmount);

    if (!trimmedTitle) {
      setError('Informe uma descrição para o lançamento.');
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }

    onAdd({
      title: trimmedTitle,
      amount: Math.round((parsedAmount + Number.EPSILON) * 100) / 100,
      category,
      fortnight,
      date,
      paid,
      note: note.trim() || undefined,
    });

    setTitle('');
    setAmountInput('');
    setNote('');
    setPaid(false);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 backdrop-blur-sm sm:items-center sm:p-4"
    >
      {/* Backdrop click target */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0"
      />

      {/* Modal / Mobile Bottom Sheet Container */}
      <div className="relative z-10 w-full max-w-lg rounded-t-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden"
        />

        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="add-modal-title" className="text-lg font-bold text-slate-50">
              Novo Lançamento
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Adicione um gasto variável ou extra e atualize o saldo na hora.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de novo lançamento"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              {error}
            </div>
          )}

          {/* Description */}
          <div>
            <label
              htmlFor="tx-title"
              className="block text-xs font-medium text-slate-300"
            >
              Descrição
            </label>
            <input
              id="tx-title"
              type="text"
              placeholder="Ex.: Farmácia, Uber, Presente..."
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              autoFocus
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Value + Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-amount"
                className="block text-xs font-medium text-slate-300"
              >
                Valor (R$)
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError(null);
                }}
                className="font-numeric mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-medium text-slate-300"
              >
                Categoria
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fortnight Selector + Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-medium text-slate-300">
                Quinzena
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
                <button
                  type="button"
                  onClick={() => setFortnight('q1')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    fortnight === 'q1'
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  1ª Q (5º DU)
                </button>
                <button
                  type="button"
                  onClick={() => setFortnight('q2')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                    fortnight === 'q2'
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  2ª Q (Dia 20)
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-300"
              >
                Data
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-numeric mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-slate-300"
            >
              Observação (opcional)
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder="Detalhes rápidos..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Paid checkbox */}
          <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-emerald-500"
            />
            <span>Já está pago (deduzir do saldo agora)</span>
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 active:scale-[0.98]"
            >
              Salvar Lançamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
