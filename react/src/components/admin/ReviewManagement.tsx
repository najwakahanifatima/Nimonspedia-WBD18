import React, { useEffect, useState } from 'react';

interface Review {
  review_id: number;
  buyer_name: string;
  product_name: string;
  rating: number;
  comment: string;
  is_hidden: boolean;
  admin_replied: number;
}

const ReviewManagement: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem('token'); // Asumsi token admin disimpan di sini

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/node/admin/reviews?page=${page}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.data) setReviews(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [page]);

  const toggleVisibility = async (id: number, currentStatus: boolean) => {
    try {
      await fetch(`/api/node/admin/reviews/${id}/visibility`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ is_hidden: !currentStatus })
      });
      fetchReviews(); // Refresh
    } catch (err) {
      alert('Failed to update visibility');
    }
  };

  const handleReply = async (id: number) => {
    const comment = prompt("Enter your response:");
    if (!comment) return;

    try {
      await fetch(`/api/node/admin/reviews/${id}/reply`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ comment })
      });
      alert('Reply sent');
      fetchReviews();
    } catch (err) {
      alert('Failed to reply');
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Review Moderation</h1>
      {loading ? <p>Loading...</p> : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="p-3 border">Product</th>
                <th className="p-3 border">User</th>
                <th className="p-3 border">Rating</th>
                <th className="p-3 border">Comment</th>
                <th className="p-3 border">Status</th>
                <th className="p-3 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.review_id} className={r.is_hidden ? "bg-red-50" : ""}>
                  <td className="p-3 border">{r.product_name}</td>
                  <td className="p-3 border">{r.buyer_name}</td>
                  <td className="p-3 border text-yellow-500">{'★'.repeat(r.rating)}</td>
                  <td className="p-3 border max-w-xs truncate" title={r.comment}>{r.comment}</td>
                  <td className="p-3 border">
                    <span className={`px-2 py-1 rounded text-xs ${r.is_hidden ? 'bg-red-200 text-red-800' : 'bg-green-200 text-green-800'}`}>
                      {r.is_hidden ? 'Hidden' : 'Visible'}
                    </span>
                  </td>
                  <td className="p-3 border space-x-2">
                    <button 
                      onClick={() => toggleVisibility(r.review_id, r.is_hidden)}
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {r.is_hidden ? 'Unhide' : 'Hide'}
                    </button>
                    {r.admin_replied === 0 && (
                      <button 
                        onClick={() => handleReply(r.review_id)}
                        className="text-green-600 hover:underline text-sm"
                      >
                        Reply
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex gap-2">
            <button disabled={page===1} onClick={()=>setPage(p=>p-1)} className="px-3 py-1 border rounded">Prev</button>
            <button onClick={()=>setPage(p=>p+1)} className="px-3 py-1 border rounded">Next</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewManagement;