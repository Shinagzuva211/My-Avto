import { Fragment, useEffect, useState } from "react";
import { fetchAdmin, adminAuthProxy } from "../../utils/api";

type User = {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  createdAt?: string;
  joined?: string;
};

function getUserKey(u: User, index: number): string {
  return u._id ?? u.id ?? u.email ?? `user-${index}`;
}

function getUserId(u: User): string | null {
  return u._id ?? u.id ?? null;
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = (await fetchAdmin(adminAuthProxy("/api/users"))) as
          | User[]
          | { users: User[] };
        setUsers(Array.isArray(data) ? data : (data.users ?? []));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Xatolik yuz berdi");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleDelete = async (user: User, key: string) => {
    const id = getUserId(user);
    if (!id) {
      alert("Foydalanuvchi ID topilmadi");
      return;
    }
    if (!confirm("Foydalanuvchini o'chirishni xohlaysizmi?")) return;

    try {
      setDeletingKey(key);
      await fetchAdmin(adminAuthProxy(`/api/users/${id}`), { method: "DELETE" });
      setUsers((prev) => prev.filter((item, idx) => getUserKey(item, idx) !== key));
      setExpandedKey(null);
    } catch (e) {
      alert(e instanceof Error ? e.message : "O'chirishda xatolik yuz berdi");
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <h1>Users</h1>
        <p>Foydalanuvchilarni boshqarish</p>
      </div>

      <div className="admin-table-wrapper">
        <div className="admin-table-header">
          <h2>Foydalanuvchilar ro'yxati ({users.length})</h2>
        </div>

        {loading ? (
          <p style={{ padding: "16px" }}>Yuklanmoqda...</p>
        ) : error ? (
          <p style={{ padding: "16px", color: "#dc3545" }}>
            Foydalanuvchilarni yuklashda xatolik: {error}
          </p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Ism</th>
                <th>Email</th>
                <th>Qo'shilgan</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, i) => {
                const key = getUserKey(user, i);
                const isExpanded = expandedKey === key;
                const isDeleting = deletingKey === key;

                return (
                  <Fragment key={key}>
                    <tr
                      className={`user-row ${isExpanded ? "user-row-expanded" : ""}`}
                      onClick={() => setExpandedKey((prev) => (prev === key ? null : key))}
                    >
                      <td>{i + 1}</td>
                      <td>{user.name ?? "-"}</td>
                      <td>{user.email ?? "-"}</td>
                      <td>
                        {user.createdAt || user.joined
                          ? new Date(user.createdAt || user.joined!).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                    <tr className="user-actions-row">
                      <td colSpan={4}>
                        <div className={`user-actions-panel ${isExpanded ? "open" : ""}`}>
                          <button
                            type="button"
                            className="btn btn-delete"
                            disabled={isDeleting}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDelete(user, key);
                            }}
                          >
                            {isDeleting ? "O'chirilmoqda..." : "O'chirish"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
