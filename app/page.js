"use client";
import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  ShoppingCart, 
  AlertCircle, 
  FileText, 
  CheckCircle2, 
  Camera, 
  Plus, 
  Trash2, 
  Save, 
  Share2,
  Edit3,
  Loader2,
  Copy
} from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState('timeline');
  const [modalState, setModalState] = useState({ isOpen: false, type: '' });
  const [formData, setFormData] = useState({});
  const [showShareModal, setShowShareModal] = useState(false);

  // Default Initial Data (Running locally for now to prevent Firebase crashes)
  const initialData = {
    projectName: "K-Project: NHÀ PHỐ",
    projectInfo: { duration: "6 tháng", status: "Đang thi công" },
    headers: {
      timeline: { title: "TIẾN ĐỘ TỔNG THỂ" },
      schedule: { title: "LỊCH LÀM VIỆC" },
      orders: { title: "DANH SÁCH ĐẶT HÀNG" },
      issues: { title: "HẠNG MỤC PHÁT SINH" },
      notes: { title: "GHI CHÚ CÔNG TRƯỜNG" },
      final: { title: "TỔNG KẾT & NGHIỆM THU" }
    },
    timeline: [
      { id: 1, phase: "Chuẩn bị & Ép cọc", start: "2024-05-01", end: "2024-05-15", progress: 100, status: "Hoàn thành" },
      { id: 2, phase: "Đào đất & Làm móng", start: "2024-05-16", end: "2024-06-10", progress: 80, status: "Đang làm" },
    ],
    schedule: [
      { id: 1, date: "2024-05-22", task: "Đổ bê tông sàn móng", team: "Đội Xây 1", note: "Cần kiểm tra thép trước 8h" }
    ],
    orders: [],
    issues: [],
    notes: [],
    final: {
      checklist: [
        { task: "Nghiệm thu phần thô", done: false },
        { task: "Lắp đặt điện nước", done: false },
        { task: "Sơn bả hoàn thiện", done: false }
      ],
      summary: "Đang cập nhật..."
    }
  };

  const [projectData, setProjectData] = useState(initialData);

  // Simulated Save Function (Replace with Firebase later)
  const saveData = (newData) => {
    setProjectData(newData);
  };

  const openModal = (type) => {
    setModalState({ isOpen: true, type });
    setFormData({});
  };

  const closeModal = () => {
    setModalState({ isOpen: false, type: '' });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const newItem = { id: Date.now(), ...formData };
    let newData = { ...projectData };

    switch (modalState.type) {
      case 'timeline':
        newData.timeline.push({ ...newItem, progress: 0, status: newItem.status || 'Chưa làm' });
        break;
      case 'schedule':
        newData.schedule.push({ ...newItem });
        break;
      case 'orders':
        newData.orders.push({ ...newItem, status: 'Mới tạo', link: '#' });
        break;
      case 'issues':
        newData.issues.push({ ...newItem, date: new Date().toLocaleDateString('vi-VN'), status: 'Chờ duyệt', cost: newItem.cost || '0' });
        break;
      case 'notes':
        newData.notes.push({ ...newItem, date: new Date().toLocaleDateString('vi-VN') });
        break;
      case 'image':
        newData.notes.push({ id: Date.now(), title: newItem.title || 'Hình ảnh mới', content: '', imageUrl: newItem.imageUrl, date: new Date().toLocaleDateString('vi-VN') });
        setActiveTab('notes');
        break;
      default:
        break;
    }

    saveData(newData);
    closeModal();
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDelete = (collection, id) => {
    const newData = { ...projectData, [collection]: projectData[collection].filter(i => i.id !== id) };
    saveData(newData);
  };

  const handleToggleFinal = (index) => {
    const newChecklist = [...projectData.final.checklist];
    newChecklist[index].done = !newChecklist[index].done;
    const newData = { ...projectData, final: { ...projectData.final, checklist: newChecklist } };
    saveData(newData);
  };

  const handleTimelineStatusChange = (id, newStatus) => {
    const newTimeline = projectData.timeline.map(item => 
      item.id === id ? { ...item, status: newStatus } : item
    );
    saveData({ ...projectData, timeline: newTimeline });
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => alert("Đã sao chép link!"))
      .catch(() => alert("Đã sao chép link!"));
      setShowShareModal(false);
  };

  const menuItems = [
    { id: 'timeline', label: 'Time line', icon: Clock },
    { id: 'schedule', label: 'Lịch Làm', icon: Calendar },
    { id: 'orders', label: 'List Order', icon: ShoppingCart },
    { id: 'issues', label: 'Phát Sinh', icon: AlertCircle },
    { id: 'notes', label: 'Note Ghi Chú', icon: FileText },
    { id: 'final', label: 'Final', icon: CheckCircle2 },
  ];

  if (!projectData.headers) return <div className="flex items-center justify-center min-h-screen"><Loader2 className="animate-spin text-blue-500" size={32} /></div>;

  const renderContent = () => {
    switch (activeTab) {
      case 'timeline':
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-end items-center">
              <button onClick={() => openModal('timeline')} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition shadow-md">
                <Plus size={18} /> Thêm Giai Đoạn
              </button>
            </div>
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-4 font-semibold text-slate-600">Giai Đoạn</th>
                    <th className="p-4 font-semibold text-slate-600">Bắt Đầu</th>
                    <th className="p-4 font-semibold text-slate-600">Kết Thúc</th>
                    <th className="p-4 font-semibold text-slate-600">Tiến Độ</th>
                    <th className="p-4 font-semibold text-slate-600">Trạng Thái</th>
                    <th className="p-4 font-semibold text-slate-600"></th>
                  </tr>
                </thead>
                <tbody>
                  {projectData.timeline.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-slate-50 transition">
                      <td className="p-4 font-medium text-slate-800">{item.phase}</td>
                      <td className="p-4 text-slate-600">{item.start}</td>
                      <td className="p-4 text-slate-600">{item.end}</td>
                      <td className="p-4">
                        <div className="w-full bg-slate-200 rounded-full h-2.5">
                          <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${item.progress || 0}%` }}></div>
                        </div>
                        <span className="text-xs text-slate-500 mt-1">{item.progress || 0}%</span>
                      </td>
                      <td className="p-4">
                        <select 
                          value={item.status}
                          onChange={(e) => handleTimelineStatusChange(item.id, e.target.value)}
                          className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer outline-none border-none appearance-none text-center shadow-sm ${
                            item.status === 'Hoàn thành' ? 'bg-green-100 text-green-700' : 
                            item.status === 'Đang làm' ? 'bg-blue-100 text-blue-700' : 
                            item.status === 'Bị stuff' ? 'bg-red-100 text-red-700' : 
                            'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <option value="Chưa làm">Chưa làm</option>
                          <option value="Đang làm">Đang làm</option>
                          <option value="Hoàn thành">Hoàn thành</option>
                          <option value="Bị stuff">Bị stuff</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <button onClick={() => handleDelete('timeline', item.id)} className="text-slate-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'schedule':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projectData.schedule.map((item) => (
                <div key={item.id} className="bg-white p-5 rounded-xl border border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-sm font-bold text-blue-600 flex items-center gap-1">
                      <Calendar size={14} /> {item.date}
                    </span>
                    <button onClick={() => handleDelete('schedule', item.id)} className="text-slate-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
                  </div>
                  <h3 className="font-bold text-lg mb-2 text-slate-800">{item.task}</h3>
                  <p className="text-slate-600 text-sm mb-3">Phụ trách: {item.team}</p>
                  {item.note && <div className="bg-slate-50 p-2 rounded text-xs text-slate-500 italic">Lưu ý: {item.note}</div>}
                </div>
              ))}
              <button onClick={() => openModal('schedule')} className="border-2 border-dashed border-slate-300 rounded-xl p-5 flex flex-col items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-500 transition hover:bg-white shadow-sm">
                <Plus size={32} />
                <span className="mt-2 font-medium">Thêm lịch làm</span>
              </button>
            </div>
          </div>
        );
      case 'orders':
        return (
          <div className="space-y-6">
            <div className="flex justify-end items-center">
              <button onClick={() => openModal('orders')} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 shadow-md">
                <Plus size={18} /> Thêm Đơn Hàng
              </button>
            </div>
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-4 font-semibold text-slate-600">Vật Tư</th>
                    <th className="p-4 font-semibold text-slate-600">Số Lượng</th>
                    <th className="p-4 font-semibold text-slate-600">Nhà Cung Cấp</th>
                    <th className="p-4 font-semibold text-slate-600">Trạng Thái</th>
                    <th className="p-4 font-semibold text-slate-600">Tài Liệu</th>
                    <th className="p-4 font-semibold text-slate-600"></th>
                  </tr>
                </thead>
                <tbody>
                  {projectData.orders.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-slate-50 transition">
                      <td className="p-4 font-medium text-slate-800">{item.item}</td>
                      <td className="p-4 text-slate-600">{item.qty}</td>
                      <td className="p-4 text-slate-600">{item.provider}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          item.status === 'Đã nhận' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <a href={item.link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center gap-1 text-sm">
                          Drive
                        </a>
                      </td>
                      <td className="p-4">
                        <button onClick={() => handleDelete('orders', item.id)} className="text-slate-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      case 'issues':
        return (
          <div className="space-y-6">
             <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex gap-3 text-rose-800 mb-4">
                <AlertCircle />
                <p className="text-sm">Mục này ghi lại các thay đổi thiết kế hoặc chi phí ngoài dự toán ban đầu.</p>
             </div>
             <div className="bg-white rounded-xl shadow-sm border">
               <div className="p-4 border-b bg-slate-50 font-bold text-slate-700 grid grid-cols-12 gap-4">
                  <span className="col-span-4">Mô tả phát sinh</span>
                  <span className="col-span-3">Ngày ghi nhận</span>
                  <span className="col-span-2">Chi phí (VNĐ)</span>
                  <span className="col-span-2">Trạng thái</span>
                  <span className="col-span-1"></span>
               </div>
               {projectData.issues.map(issue => (
                 <div key={issue.id} className="p-4 grid grid-cols-12 gap-4 border-b items-center hover:bg-slate-50">
                    <span className="col-span-4 font-medium">{issue.desc}</span>
                    <span className="col-span-3 text-slate-500">{issue.date}</span>
                    <span className="col-span-2 text-rose-600 font-bold">{issue.cost}</span>
                    <span className="col-span-2 text-xs uppercase font-bold text-emerald-600">{issue.status}</span>
                    <span className="col-span-1 flex justify-end">
                      <button onClick={() => handleDelete('issues', issue.id)} className="text-slate-400 hover:text-red-500 transition"><Trash2 size={16} /></button>
                    </span>
                 </div>
               ))}
               <button onClick={() => openModal('issues')} className="w-full p-4 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition font-medium flex items-center justify-center gap-2 rounded-b-xl">
                 <Plus size={18} /> Ghi nhận phát sinh mới
               </button>
             </div>
          </div>
        );
      case 'notes':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projectData.notes.map(note => (
                <div key={note.id} className="bg-yellow-50 p-6 rounded-xl shadow-sm border border-yellow-100 relative group overflow-hidden">
                  <button onClick={() => handleDelete('notes', note.id)} className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition bg-white/80 p-1 rounded-full shadow-sm">
                    <Trash2 size={18} />
                  </button>
                  {note.imageUrl && (
                    <div className="mb-4 -mx-6 -mt-6">
                      <img src={note.imageUrl} alt={note.title} className="w-full h-48 object-cover" />
                    </div>
                  )}
                  <h3 className="font-bold text-lg mb-2 text-yellow-900 uppercase text-sm tracking-wider">{note.title}</h3>
                  <p className="text-yellow-800 whitespace-pre-line">{note.content}</p>
                  <div className="mt-4 pt-4 border-t border-yellow-200/50 text-[10px] text-yellow-600 font-medium flex justify-between items-center">
                    <span>NGÀY TẠO: {note.date}</span>
                  </div>
                </div>
              ))}
              <div onClick={() => openModal('notes')} className="bg-white border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center min-h-[150px] cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition group shadow-sm">
                <Plus size={24} className="text-slate-300 group-hover:text-blue-400" />
                <span className="text-slate-400 group-hover:text-blue-500 font-medium mt-2">Thêm ghi chú mới</span>
              </div>
            </div>
          </div>
        );
      case 'final':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl border shadow-sm">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-500" /> Checklist Nghiệm Thu
                </h3>
                <div className="space-y-3">
                  {projectData.final.checklist.map((item, idx) => (
                    <div key={idx} onClick={() => handleToggleFinal(idx)} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition cursor-pointer border border-transparent hover:border-slate-200">
                      <input 
                        type="checkbox" 
                        checked={item.done} 
                        readOnly
                        className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer pointer-events-none"
                      />
                      <span className={item.done ? 'text-slate-400 line-through' : 'text-slate-700 font-medium'}>
                        {item.task}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white p-6 rounded-xl border shadow-sm">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <FileText className="text-blue-500" /> Báo Cáo Tổng Hợp
                </h3>
                <div className="p-4 bg-blue-50 rounded-lg text-blue-900 leading-relaxed italic border border-blue-100">
                  "{projectData.final.summary}"
                </div>
                <div className="mt-6 flex gap-3">
                   <button className="flex-1 border-2 border-slate-800 text-slate-800 py-3 rounded-lg font-bold hover:bg-slate-100 transition flex items-center justify-center gap-2">
                     <Save size={18} /> Lưu Bản Nháp
                   </button>
                   <button onClick={() => setShowShareModal(true)} className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 shadow-lg shadow-blue-200">
                     <Share2 size={18} /> Chia sẻ dự án
                   </button>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      
      {/* Clean Gradient Header Area (Replaced Custom Image Header) */}
      <div className="relative h-48 md:h-64 w-full bg-gradient-to-br from-blue-900 via-slate-800 to-blue-950 overflow-hidden group">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]"></div>
        
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex-1">
              <div className="group/title relative inline-block">
                <div className="text-blue-200 text-lg md:text-xl font-bold mb-1 tracking-wide uppercase drop-shadow-md">
                  {projectData.projectName}
                </div>
                <h1 className="text-3xl md:text-5xl font-black text-white drop-shadow-lg tracking-tight uppercase">
                  {projectData.headers[activeTab]?.title}
                </h1>
              </div>
              
              <div className="mt-4 flex flex-wrap items-center gap-3 text-white/90 text-sm font-medium">
                <span className="bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg border border-white/10">
                  <Clock size={14} /> Dự án: {projectData.projectInfo?.duration || 'Chưa cập nhật'}
                </span>
                <span className="bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-2 shadow-lg border border-white/10">
                  <CheckCircle2 size={14} className="text-emerald-400" /> Trạng thái: {projectData.projectInfo?.status || 'Chưa cập nhật'}
                </span>
              </div>
            </div>
            
            <button onClick={() => setShowShareModal(true)} className="flex items-center gap-2 bg-white text-slate-900 px-6 py-3 rounded-xl font-bold shadow-xl hover:bg-slate-100 transition-all transform hover:-translate-y-1 active:scale-95 whitespace-nowrap">
              <Share2 size={18} className="text-blue-600" /> Chia sẻ
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 -mt-8 relative z-10">
        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl shadow-xl border p-2 flex overflow-x-auto no-scrollbar gap-1 mb-8">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold transition-all whitespace-nowrap ${
                  activeTab === item.id 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="min-h-[400px]">
          {renderContent()}
        </div>
      </div>

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
             <div className="p-6 text-center">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Share2 size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Chia Sẻ Dự Án</h3>
                <p className="text-sm text-slate-500 mb-6">Gửi đường link này cho khách hàng hoặc thợ.</p>
                
                <button onClick={copyShareLink} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition shadow-md">
                   <Copy size={18} /> Sao Chép Đường Link
                </button>
                <button onClick={() => setShowShareModal(false)} className="w-full mt-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 px-4 rounded-xl transition">
                   Đóng
                </button>
             </div>
           </div>
        </div>
      )}

      {/* Custom Modal for Adding Data */}
      {modalState.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b bg-slate-50">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                {modalState.type === 'timeline' && <><Clock className="text-blue-500"/> Thêm Giai Đoạn Mới</>}
                {modalState.type === 'schedule' && <><Calendar className="text-blue-500"/> Thêm Lịch Làm Việc</>}
                {modalState.type === 'orders' && <><ShoppingCart className="text-blue-500"/> Thêm Đơn Hàng</>}
                {modalState.type === 'issues' && <><AlertCircle className="text-rose-500"/> Ghi Nhận Phát Sinh</>}
                {modalState.type === 'notes' && <><FileText className="text-yellow-500"/> Thêm Ghi Chú</>}
              </h3>
            </div>
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {modalState.type === 'timeline' && (
                <>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Tên giai đoạn</label><input required name="phase" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 focus:ring-0 p-2.5 rounded-xl transition" placeholder="VD: Đổ móng" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-sm font-bold text-slate-700 mb-1">Bắt đầu</label><input type="date" name="start" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" /></div>
                    <div><label className="block text-sm font-bold text-slate-700 mb-1">Kết thúc</label><input type="date" name="end" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" /></div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1">Trạng thái hiện tại</label>
                    <select name="status" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl bg-white font-medium transition" defaultValue="Chưa làm">
                      <option value="Chưa làm">Chưa làm</option>
                      <option value="Đang làm">Đang làm</option>
                      <option value="Hoàn thành">Hoàn thành</option>
                      <option value="Bị stuff">Bị stuff</option>
                    </select>
                  </div>
                </>
              )}

              {modalState.type === 'schedule' && (
                <>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Tên công việc</label><input required name="task" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: Lắp thép cột" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Ngày thực hiện</label><input type="date" name="date" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Đội phụ trách</label><input name="team" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: Đội Sắt" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Lưu ý thêm</label><input name="note" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: Kiểm tra bản vẽ trước khi làm" /></div>
                </>
              )}

              {modalState.type === 'orders' && (
                <>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Tên vật tư</label><input required name="item" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: Gạch ống" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Số lượng</label><input name="qty" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: 5000 viên" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Nhà cung cấp</label><input name="provider" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" /></div>
                </>
              )}

              {modalState.type === 'issues' && (
                <>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Mô tả phát sinh</label><textarea required name="desc" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" rows="3" placeholder="Lý do phát sinh..."></textarea></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Chi phí ước tính (VNĐ)</label><input type="text" name="cost" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: 1,500,000" /></div>
                </>
              )}

              {modalState.type === 'notes' && (
                <>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Tiêu đề ghi chú</label><input required name="title" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" placeholder="VD: Lưu ý màu sơn" /></div>
                  <div><label className="block text-sm font-bold text-slate-700 mb-1">Nội dung chi tiết</label><textarea required name="content" onChange={handleFormChange} className="w-full border-2 border-slate-200 focus:border-blue-500 p-2.5 rounded-xl transition" rows="4" placeholder="Nhập nội dung..."></textarea></div>
                </>
              )}

              <div className="flex gap-3 pt-4 border-t mt-6">
                <button type="button" onClick={closeModal} className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition">Hủy Bỏ</button>
                <button type="submit" className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200">Lưu Dữ Liệu</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;