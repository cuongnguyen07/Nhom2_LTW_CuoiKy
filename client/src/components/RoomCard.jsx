const RoomCard = ({ room, onViewDetail }) => {
  const { _id, roomNumber, title, price, area, status } = room;

  return (
    <article
      style={{
        border: '1px solid #ddd',
        borderRadius: '8px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <h3>{`Phòng ${roomNumber}: ${title}`}</h3>
      <p>{`Giá thuê: ${price?.toLocaleString('vi-VN')} VNĐ/tháng`}</p>
      <p>{`Diện tích: ${area} m²`}</p>
      <p>{`Trạng thái: ${status === 'available' ? 'Còn trống' : 'Đã thuê'}`}</p>

      {/* TODO: Chuyen sang dung Link toi /rooms/:id sau khi ghep React Router */}
      <button type="button" onClick={() => onViewDetail && onViewDetail(_id)}>
        Xem chi tiết
      </button>
    </article>
  );
};

export default RoomCard;