import { useState } from "react";
import { issueLoan } from "../../api/loans.js";
import { useToast } from "../../hooks/useToast.js";
import { addDaysToInputDate, formatDate, getApiErrorMessage, toInputDate } from "../../lib/format.js";
import { Alert } from "../ui/Alert.jsx";
import { Button } from "../ui/Button.jsx";
import { Input } from "../ui/Input.jsx";
import { Modal } from "../ui/Modal.jsx";

export function IssueLoanModal({ open, request, onClose, onIssued }) {
  const toast = useToast();
  const [dueDate, setDueDate] = useState(() => addDaysToInputDate(14));
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setFieldError("");

    if (!dueDate) {
      setFieldError("Choose a due date.");
      return;
    }
    if (dueDate < toInputDate()) {
      setFieldError("Due date cannot be in the past.");
      return;
    }

    setSaving(true);
    try {
      const loan = await issueLoan({ requestId: request.id, dueDate });
      toast.success(`“${request.book?.title}” issued. Due ${formatDate(loan.dueDate)}.`);
      onIssued?.(loan);
      onClose();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to issue this book."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Issue book"
      description="Confirm student, reserved copy, and due date."
      closeDisabled={saving}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="issue-loan-form" loading={saving}>
            Issue book
          </Button>
        </>
      }
    >
      {request ? (
        <>
          <div className="mb-4 rounded-md border border-neutral-200 bg-neutral-50 p-3.5">
            <p className="text-sm font-semibold text-neutral-900">{request.book?.title}</p>
            <p className="mt-0.5 text-xs text-neutral-500">{request.book?.author}</p>
            <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-neutral-200 pt-2.5 text-xs">
              <div>
                <dt className="text-[11px] font-medium text-neutral-400">Student</dt>
                <dd className="mt-0.5 font-medium text-neutral-800">{request.student?.name}</dd>
                <dd className="text-neutral-500">{request.student?.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-neutral-400">Reserved copy</dt>
                <dd className="mt-0.5 font-mono font-medium text-neutral-800">
                  #{request.reservedCopy?.copyNumber}
                </dd>
              </div>
            </dl>
          </div>

          {error ? (
            <Alert variant="error" className="mb-4">
              {error}
            </Alert>
          ) : null}

          <form id="issue-loan-form" onSubmit={handleSubmit}>
            <Input
              label="Due date"
              type="date"
              min={toInputDate()}
              value={dueDate}
              onChange={(event) => {
                setDueDate(event.target.value);
                setFieldError("");
              }}
              error={fieldError}
              disabled={saving}
            />
          </form>
        </>
      ) : null}
    </Modal>
  );
}
