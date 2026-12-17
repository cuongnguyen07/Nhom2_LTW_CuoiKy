import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useDebounce from '../hooks/useDebounce';
import RoomCard from '../components/RoomCard';

const PublicRoomsPage = ({ onSelectRoom }) => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchTerm, 500);
  const itemsPerPage = 6;

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await fetch('/api/rooms');
        if (!response.ok) {
          throw new Error('Không thể tải danh sách phòng trọ');
        }
        const data = await response.json();
        setRooms(Array.isArray(data) ? data : data.rooms || []);
      } catch (err) {
        setError(err.message || 'Đã xảy ra lỗi kết nối máy chủ');
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, []);

  const filteredRooms = rooms.filter((room) => {
    const keyword = debouncedSearch.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      room.roomNumber?.toLowerCase().includes(keyword) ||
      room.description?.toLowerCase().includes(keyword) ||
      room.boardingHouseId?.name?.toLowerCase().includes(keyword) ||
      room.boardingHouseId?.address?.toLowerCase().includes(keyword);

    const matchPrice = !maxPrice || Number(room.price) <= Number(maxPrice);
    return matchKeyword && matchPrice;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / itemsPerPage));
  const paginatedRooms = filteredRooms.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handleResetFilter = () => {
    setSearchTerm('');
    setMaxPrice('');
    setPage(1);
  };

  const handleViewDetail = (id) => {
    if (onSelectRoom) onSelectRoom(id);
    else navigate(`/rooms/${id}`);
  };

  return (
    <main style={{ maxWidth: '1080px', margin: '0 auto', padding: '24px 16px', color: '#111' }}>
      <header style={{ marginBottom: '20px', borderBottom: '1px solid #ddd', paddingBottom: '12px' }}>
        <h1>Danh sách phòng trọ đang trống</h1>
        <p style={{ color: '#555' }}>Tìm kiếm và lọc phòng phù hợp với nhu cầu của bạn</p>
      </header>

      <section
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
          padding: '16px',
          border: '1px solid #ddd',
          borderRadius: '8px',
          backgroundColor: '#fafafa',
        }}
      >
        <input
          type="text"
          placeholder="Tìm theo số phòng, dãy trọ, địa chỉ..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          style={{ flex: '1 1 240px', padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <input
          type="number"
          placeholder="Giá tối đa (VNĐ)..."
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          style={{ flex: '1 1 180px', padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <button
          type="button"
          onClick={handleResetFilter}
          style={{
            padding: '8px 16px',
            border: '1px solid #111',
            borderRadius: '4px',
            backgroundColor: '#fff',
            color: '#111',
            cursor: 'pointer',
          }}
        >
          Đặt lại
        </button>
      </section>

      {loading && <p>Đang tải danh sách phòng...</p>}
      {error && <p style={{ color: '#b00020' }}>{error}</p>}
      {!loading && !error && paginatedRooms.length === 0 && <p>Không tìm thấy phòng trọ nào phù hợp.</p>}

      {!loading && !error && paginatedRooms.length > 0 && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
          {paginatedRooms.map((room) => (
            <RoomCard key={room._id} room={room} onViewDetail={handleViewDetail} />
          ))}
        </section>
      )}

      {!loading && totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '24px' }}>
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            style={{ padding: '6px 14px', border: '1px solid #111', backgroundColor: '#fff', cursor: 'pointer' }}
          >
            Trang trước
          </button>
          <span style={{ alignSelf: 'center' }}>{`Trang ${page} / ${totalPages}`}</span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            style={{ padding: '6px 14px', border: '1px solid #111', backgroundColor: '#fff', cursor: 'pointer' }}
          >
            Trang sau
          </button>
        </div>
      )}
    </main>
  );
};

export default PublicRoomsPage;
