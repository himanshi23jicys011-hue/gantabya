import { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import api from '../lib/api';
import { FaQuestionCircle, FaChevronDown, FaHeadset, FaEnvelope } from 'react-icons/fa';

interface Faq {
  id: string;
  question: string;
  answer: string;
}

export default function AdminSupport() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const res = await api.get('/user/faqs');
        setFaqs(res.data.faqs || []);
      } catch (err) {
        console.error('Failed to load FAQs');
      } finally {
        setLoading(false);
      }
    };
    fetchFaqs();
  }, []);

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-indigo-100 p-3 rounded-xl">
            <FaHeadset className="text-2xl text-indigo-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Support &amp; Help</h1>
            <p className="text-sm text-gray-500">
              Common questions answered. Need more help? Reach our team below.
            </p>
          </div>
        </div>

        {/* Contact card */}
        <div className="mb-8 rounded-xl border border-indigo-200 bg-indigo-50 p-5">
          <div className="flex items-center gap-3">
            <FaEnvelope className="text-indigo-600 text-xl" />
            <div>
              <p className="font-semibold text-gray-900">Contact support</p>
              <a
                href="mailto:contact@gogantabya.com"
                className="text-indigo-600 hover:underline"
              >
                contact@gogantabya.com
              </a>
            </div>
          </div>
        </div>

        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <FaQuestionCircle className="text-indigo-600" /> Frequently Asked Questions
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : faqs.length === 0 ? (
          <p className="text-gray-500">No FAQs available yet.</p>
        ) : (
          <div className="space-y-3">
            {faqs.map((faq) => {
              const isOpen = openFaq === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-semibold text-gray-900">{faq.question}</span>
                    <FaChevronDown
                      className={`shrink-0 text-gray-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-gray-600 whitespace-pre-line">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
