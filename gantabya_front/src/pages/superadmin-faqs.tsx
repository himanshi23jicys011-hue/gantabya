import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import superAdminApi from "../lib/superAdminApi";
import { SuperAdminLayout } from "../components/SuperAdminLayout";
import {
  FaQuestionCircle,
  FaPlus,
  FaTrash,
  FaToggleOn,
  FaToggleOff,
} from "react-icons/fa";

interface Faq {
  id: string;
  question: string;
  answer: string;
  displayOrder: number;
  isActive: boolean;
}

const emptyForm = { question: "", answer: "", displayOrder: 0 };

export default function SuperAdminFaqs() {
  const navigate = useNavigate();
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchFaqs = async () => {
    try {
      const res = await superAdminApi.get("/superadmin/faqs");
      setFaqs(res.data.faqs);
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate("/superadmin");
      } else {
        setError("Failed to load FAQs");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) {
      setError("Question and answer are required");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await superAdminApi.post("/superadmin/faqs", form);
      setForm(emptyForm);
      fetchFaqs();
    } catch (err: any) {
      setError(err.response?.data?.errorMessage || "Failed to create FAQ");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (faq: Faq) => {
    try {
      await superAdminApi.patch(`/superadmin/faqs/${faq.id}`, {
        isActive: !faq.isActive,
      });
      fetchFaqs();
    } catch {
      setError("Failed to update FAQ");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this FAQ?")) return;
    try {
      await superAdminApi.delete(`/superadmin/faqs/${id}`);
      fetchFaqs();
    } catch {
      setError("Failed to delete FAQ");
    }
  };

  return (
    <SuperAdminLayout>
      <div className="mb-6 flex items-center gap-3">
        <div className="bg-red-600 p-3 rounded-xl">
          <FaQuestionCircle className="text-2xl text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">FAQs</h2>
          <p className="text-sm text-gray-400">
            Shown at the bottom of the user home page and in the admin support section.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="mb-8 rounded-2xl border border-gray-700 bg-gray-800/60 p-5"
      >
        <h3 className="mb-4 text-lg font-semibold text-white">Add a FAQ</h3>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-gray-300">Question</label>
            <input
              type="text"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="e.g. How do I cancel a booking?"
              className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">Answer</label>
            <textarea
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              rows={3}
              placeholder="Write the answer here..."
              className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <div className="w-40">
            <label className="mb-1 block text-sm text-gray-300">Display order</label>
            <input
              type="number"
              value={form.displayOrder}
              onChange={(e) =>
                setForm({ ...form, displayOrder: Number(e.target.value) || 0 })
              }
              className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-white focus:border-red-500 focus:outline-none"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          <FaPlus /> {saving ? "Adding..." : "Add FAQ"}
        </button>
      </form>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : faqs.length === 0 ? (
        <p className="text-gray-400">No FAQs yet.</p>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.id}
              className={`rounded-2xl border p-5 ${
                faq.isActive
                  ? "border-gray-700 bg-gray-800/60"
                  : "border-gray-800 bg-gray-900/40 opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-white">{faq.question}</p>
                  <p className="mt-1 text-sm text-gray-400">{faq.answer}</p>
                  <p className="mt-2 text-xs text-gray-500">Order: {faq.displayOrder}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    onClick={() => handleToggle(faq)}
                    title={faq.isActive ? "Active" : "Hidden"}
                  >
                    {faq.isActive ? (
                      <FaToggleOn className="text-2xl text-green-500" />
                    ) : (
                      <FaToggleOff className="text-2xl text-gray-500" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(faq.id)}
                    className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                    title="Delete"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </SuperAdminLayout>
  );
}
