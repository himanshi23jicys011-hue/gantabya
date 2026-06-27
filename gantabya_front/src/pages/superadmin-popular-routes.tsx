import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import superAdminApi from "../lib/superAdminApi";
import { SuperAdminLayout } from "../components/SuperAdminLayout";
import { CityAutocomplete } from "../components/CityAutocomplete";
import {
  FaMapMarkedAlt,
  FaPlus,
  FaTrash,
  FaToggleOn,
  FaToggleOff,
  FaArrowRight,
} from "react-icons/fa";

interface PopularRoute {
  id: string;
  fromCity: string;
  toCity: string;
  label: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isActive: boolean;
}

const emptyForm = {
  fromCity: "",
  toCity: "",
  label: "",
  imageUrl: "",
  displayOrder: 0,
};

export default function SuperAdminPopularRoutes() {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<PopularRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchRoutes = async () => {
    try {
      const res = await superAdminApi.get("/superadmin/popular-routes");
      setRoutes(res.data.routes);
    } catch (err: any) {
      if (err.response?.status === 401) {
        navigate("/superadmin");
      } else {
        setError("Failed to load popular routes");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fromCity.trim() || !form.toCity.trim()) {
      setError("From and To cities are required");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await superAdminApi.post("/superadmin/popular-routes", form);
      setForm(emptyForm);
      fetchRoutes();
    } catch (err: any) {
      setError(err.response?.data?.errorMessage || "Failed to create route");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (route: PopularRoute) => {
    try {
      await superAdminApi.patch(`/superadmin/popular-routes/${route.id}`, {
        isActive: !route.isActive,
      });
      fetchRoutes();
    } catch {
      setError("Failed to update route");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this popular route?")) return;
    try {
      await superAdminApi.delete(`/superadmin/popular-routes/${id}`);
      fetchRoutes();
    } catch {
      setError("Failed to delete route");
    }
  };

  return (
    <SuperAdminLayout>
      <div className="mb-6 flex items-center gap-3">
        <div className="bg-red-600 p-3 rounded-xl">
          <FaMapMarkedAlt className="text-2xl text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Popular Routes</h2>
          <p className="text-sm text-gray-400">
            These routes appear on the user home page. Clicking one searches buses for today.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Create form */}
      <form
        onSubmit={handleCreate}
        className="mb-8 rounded-2xl border border-gray-700 bg-gray-800/60 p-5"
      >
        <h3 className="mb-4 text-lg font-semibold text-white">Add a route</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-gray-300">From city</label>
            <CityAutocomplete
              value={form.fromCity}
              onChange={(v) => setForm({ ...form, fromCity: v })}
              placeholder="e.g. Kathmandu"
              className="bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">To city</label>
            <CityAutocomplete
              value={form.toCity}
              onChange={(v) => setForm({ ...form, toCity: v })}
              placeholder="e.g. Pokhara"
              className="bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Label (optional)
            </label>
            <input
              type="text"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="e.g. Most booked"
              className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Image URL (optional)
            </label>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="https://..."
              className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-white placeholder-gray-500 focus:border-red-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-300">
              Display order
            </label>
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
          <FaPlus /> {saving ? "Adding..." : "Add route"}
        </button>
      </form>

      {/* List */}
      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : routes.length === 0 ? (
        <p className="text-gray-400">No popular routes yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {routes.map((route) => (
            <div
              key={route.id}
              className={`rounded-2xl border p-5 ${
                route.isActive
                  ? "border-gray-700 bg-gray-800/60"
                  : "border-gray-800 bg-gray-900/40 opacity-60"
              }`}
            >
              {route.imageUrl && (
                <img
                  src={route.imageUrl}
                  alt={`${route.fromCity} to ${route.toCity}`}
                  className="mb-3 h-28 w-full rounded-lg object-cover"
                />
              )}
              {route.label && (
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-red-400">
                  {route.label}
                </p>
              )}
              <div className="flex items-center gap-2 text-lg font-bold text-white">
                <span>{route.fromCity}</span>
                <FaArrowRight className="text-sm text-gray-400" />
                <span>{route.toCity}</span>
              </div>
              <p className="mt-1 text-xs text-gray-500">Order: {route.displayOrder}</p>
              <div className="mt-4 flex items-center justify-between">
                <button
                  onClick={() => handleToggle(route)}
                  className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"
                >
                  {route.isActive ? (
                    <FaToggleOn className="text-2xl text-green-500" />
                  ) : (
                    <FaToggleOff className="text-2xl text-gray-500" />
                  )}
                  {route.isActive ? "Active" : "Hidden"}
                </button>
                <button
                  onClick={() => handleDelete(route.id)}
                  className="rounded-lg p-2 text-red-400 transition hover:bg-red-500/10"
                  title="Delete"
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SuperAdminLayout>
  );
}
