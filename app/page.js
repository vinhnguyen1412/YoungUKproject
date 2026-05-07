"use client";

// app/page.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Save,
  Plus,
  Trash2,
  Image as ImageIcon,
  Calendar,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  PlayCircle,
  HardDrive,
  Phone,
  User,
  MapPin,
  ExternalLink,
  Info,
  TrendingUp,
  TrendingDown,
  Wallet,
  Calculator,
  UserCheck,
  X,
  ChevronLeft,
  FolderGit2,
  Paperclip,
  LayoutDashboard,
} from "lucide-react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithCustomToken,
} from "firebase/auth";
import { doc, getFirestore, onSnapshot, setDoc } from "firebase/firestore";

let app;
let auth;
let db;
let appId = "k-project-pro";

try {
  const firebaseConfig =
    typeof __firebase_config !== "undefined"
      ? JSON.parse(__firebase_config)
      : {};
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  appId = typeof __app_id !== "undefined" ? __app_id : "k-project-pro";
} catch (error) {
  console.warn("Firebase config not found or invalid. Running locally.", error);
}

const STATUS_CONFIG = {
  HOAN_THANH: {
    label: "Hoàn thành",
    color: "bg-green-500 text-white",
    icon: CheckCircle2,
  },
  CHUA_LAM: {
    label: "Chưa làm",
    color: "bg-slate-300 text-slate-800",
    icon: Clock,
  },
  DANG_LAM: {
    label: "Đang làm",
    color: "bg-blue-500 text-white",
    icon: PlayCircle,
  },
  STUFF: {
    label: "Bị Stuff",
    color: "bg-red-500 text-white",
    icon: AlertCircle,
  },
};

const GROUP_COLORS = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-purple-600",
  "bg-pink-600",
  "bg-emerald-600",
  "bg-orange-600",
];

const TAB_COVERS = {
  baoGia:
    "/create-a-photorealistic-image-of-miniature-construction-site-spread-across-blueprint_11438805.jpg!w700wp",
  congViec:
    "/pngtree-painting-of-a-contemporary-building-construction-site-on-white-background-including-image_15883562.jpg",
  listOrder:
    "/professional-engineer-in-protective-helmet-and-blueprints-paper-at-house-building-construction-site-photo.jpg",
  phatSinh:
    "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&q=80&w=2000",
  ghiChu:
    "/pngtree-construction-company-plans-a-sketch-of-new-building-image_15747469.jpg",
  final:
    "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=2000",
};

const SHARED_DOC_ID = "main_state";

const createNewProject = (id, name) => ({
  id,
  name,
  date: new Date().toISOString().split("T")[0],
  intro: {
    host: { address: "", phone: "", email: "" },
    pm: { name: "", phone: "" },
  },
  tasksBoard: [
    {
      id: "g1",
      name: "GIAI ĐOẠN 1: CHUẨN BỊ MẶT BẰNG",
      color: GROUP_COLORS[0],
      tasks: [
        {
          id: "t1",
          name: "Khảo sát và đo đạc",
          assignee: "",
          dueDate: "",
          status: "CHUA_LAM",
          solution: "",
          images: [],
        },
      ],
    },
  ],
  tabs: {
    baoGia: { files: [] },
    listOrder: { items: [] },
    phatSinh: { items: [] },
    ghiChu: { notes: [] },
    final: { tongThu: 0, nhanCong: 0 },
  },
});

const INITIAL_STATE = {
  projects: [createNewProject("p_default_1", "DỰ ÁN CẢI TẠO BIỆT THỰ VƯỜN K-PARK")],
};

const safeMerge = (base, source) => {
  if (!source || typeof source !== "object") return base;

  if (Array.isArray(source.projects)) {
    return { projects: source.projects };
  }

  if (source.projectMeta) {
    const migratedProject = createNewProject(
      "migrated_1",
      source.projectMeta.name || "Dự án Cũ",
    );
    migratedProject.date = source.projectMeta.date || migratedProject.date;
    migratedProject.intro = source.intro || migratedProject.intro;
    migratedProject.tabs = {
      ...migratedProject.tabs,
      ...(source.tabs || {}),
    };
    return { projects: [migratedProject] };
  }

  return base;
};

const serialize = (value) => JSON.stringify(value);

const InlineInput = ({
  value,
  onChange,
  type = "text",
  className = "",
  placeholder = "",
}) => (
  <input
    type={type}
    value={value !== null && value !== undefined ? value : ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className={`bg-transparent border-b border-transparent hover:border-blue-300 focus:border-blue-500 outline-none transition-all px-1 ${className}`}
  />
);

const StatusSelector = ({ value, onChange }) => {
  const safeValue = STATUS_CONFIG[value] ? value : "CHUA_LAM";

  return (
    <select
      value={safeValue}
      onChange={(e) => onChange(e.target.value)}
      className={`px-3 py-1.5 rounded-md text-xs font-bold border-none cursor-pointer transition-all outline-none appearance-none text-center shadow-sm ${STATUS_CONFIG[safeValue].color}`}
    >
      {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
        <option key={key} value={key} className="bg-white text-slate-800">
          {cfg.label}
        </option>
      ))}
    </select>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [data, setData] = useState(INITIAL_STATE);
  const [activeProjectId, setActiveProjectId] = useState(null);
  const [activeTab, setActiveTab] = useState("congViec");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const hasHydratedRef = useRef(false);
  const lastSyncedDataRef = useRef(serialize(INITIAL_STATE));

  const activeProject = useMemo(() => {
    if (!activeProjectId) return null;
    return data.projects.find((project) => project.id === activeProjectId) || null;
  }, [activeProjectId, data.projects]);

  const stats = useMemo(() => {
    if (!activeProject) return null;

    const listOrderItems = Array.isArray(activeProject.tabs.listOrder?.items)
      ? activeProject.tabs.listOrder.items
      : [];
    const vatTuTotal = listOrderItems.reduce(
      (acc, item) => acc + (Number(item?.qty || 0) * Number(item?.price || 0)),
      0,
    );

    const phatSinhItems = Array.isArray(activeProject.tabs.phatSinh?.items)
      ? activeProject.tabs.phatSinh.items
      : [];
    const phatSinhTotal = phatSinhItems.reduce(
      (acc, item) => acc + Number(item?.cost || 0),
      0,
    );

    const nhanCongRaw = Number(activeProject.tabs.final?.nhanCong);
    const nhanCong = Number.isNaN(nhanCongRaw) ? 5000 : nhanCongRaw;

    const tongThuRaw = Number(activeProject.tabs.final?.tongThu);
    const tongThu = Number.isNaN(tongThuRaw) ? 0 : tongThuRaw;

    const tongChi = vatTuTotal + phatSinhTotal + nhanCong;
    const loiNhuan = tongThu - tongChi;

    return { vatTuTotal, phatSinhTotal, nhanCong, tongThu, tongChi, loiNhuan };
  }, [activeProject]);

  useEffect(() => {
    if (!auth) return;

    let mounted = true;

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== "undefined" && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };

    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (mounted) setUser(currentUser);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user || !db) return;

    const sharedDocRef = doc(
      db,
      "artifacts",
      appId,
      "public",
      "data",
      "project_state",
      SHARED_DOC_ID,
    );

    const unsubscribe = onSnapshot(
      sharedDocRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          hasHydratedRef.current = true;
          return;
        }

        try {
          const merged = safeMerge(INITIAL_STATE, snapshot.data());
          const serialized = serialize(merged);

          lastSyncedDataRef.current = serialized;
          hasHydratedRef.current = true;

          setData((prev) => {
            if (serialize(prev) === serialized) return prev;
            return merged;
          });
        } catch (error) {
          console.error("Merge error:", error);
        }
      },
      (error) => {
        console.error("Firestore error:", error);
        hasHydratedRef.current = true;
      },
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!db || !user || !hasHydratedRef.current) return;

    const serialized = serialize(data);
    if (serialized === lastSyncedDataRef.current) return;

    const timeout = window.setTimeout(async () => {
      try {
        const sharedDocRef = doc(
          db,
          "artifacts",
          appId,
          "public",
          "data",
          "project_state",
          SHARED_DOC_ID,
        );
        await setDoc(sharedDocRef, data);
        lastSyncedDataRef.current = serialized;
      } catch (error) {
        console.error("Autosave failed:", error);
      }
    }, 800);

    return () => window.clearTimeout(timeout);
  }, [data, user]);

  useEffect(() => {
    if (!activeProjectId) return;
    const exists = data.projects.some((project) => project.id === activeProjectId);
    if (!exists) setActiveProjectId(null);
  }, [activeProjectId, data.projects]);

  const notify = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const copyText = async (text) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      console.warn("Clipboard API failed, using fallback.", error);
    }

    try {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      return true;
    } catch (error) {
      console.error("Fallback copy failed:", error);
      return false;
    }
  };

  const handleSaveAndShare = async () => {
    setLoading(true);

    try {
      if (user && db) {
        const sharedDocRef = doc(
          db,
          "artifacts",
          appId,
          "public",
          "data",
          "project_state",
          SHARED_DOC_ID,
        );
        await setDoc(sharedDocRef, data);
        lastSyncedDataRef.current = serialize(data);
      }

      await copyText(window.location.href);
      notify("Saved to cloud and copied link successfully!", "success");
    } catch (error) {
      console.error(error);
      notify("Something went wrong while saving.", "error");
    } finally {
      setLoading(false);
    }
  };

  const updateProjectField = (projectId, fieldPath, value) => {
    setData((prev) => {
      const nextProjects = prev.projects.map((project) => {
        if (project.id !== projectId) return project;

        const keys = fieldPath.split(".");

        if (keys.length === 1) {
          return { ...project, [keys[0]]: value };
        }

        if (keys.length === 2) {
          return {
            ...project,
            [keys[0]]: {
              ...project[keys[0]],
              [keys[1]]: value,
            },
          };
        }

        if (keys.length === 3) {
          const level1 = keys[0];
          const level2 = keys[1];
          const level3 = keys[2];

          return {
            ...project,
            [level1]: {
              ...project[level1],
              [level2]: {
                ...project[level1]?.[level2],
                [level3]: value,
              },
            },
          };
        }

        return project;
      });

      return { ...prev, projects: nextProjects };
    });
  };

  const updateTabItem = (projectId, tabKey, listKey, index, field, value) => {
    setData((prev) => {
      const nextProjects = prev.projects.map((project) => {
        if (project.id !== projectId) return project;

        const list = Array.isArray(project.tabs[tabKey]?.[listKey])
          ? [...project.tabs[tabKey][listKey]]
          : [];

        if (list[index]) {
          list[index] = { ...list[index], [field]: value };
        }

        return {
          ...project,
          tabs: {
            ...project.tabs,
            [tabKey]: {
              ...project.tabs[tabKey],
              [listKey]: list,
            },
          },
        };
      });

      return { ...prev, projects: nextProjects };
    });
  };

  const setTabItems = (projectId, tabKey, listKey, newList) => {
    setData((prev) => {
      const nextProjects = prev.projects.map((project) => {
        if (project.id !== projectId) return project;

        return {
          ...project,
          tabs: {
            ...project.tabs,
            [tabKey]: {
              ...project.tabs[tabKey],
              [listKey]: newList,
            },
          },
        };
      });

      return { ...prev, projects: nextProjects };
    });
  };

  const updateTaskBoardGroup = (projectId, groupIndex, field, value) => {
    setData((prev) => {
      const nextProjects = prev.projects.map((project) => {
        if (project.id !== projectId) return project;

        const nextBoard = [...project.tasksBoard];
        nextBoard[groupIndex] = {
          ...nextBoard[groupIndex],
          [field]: value,
        };

        return { ...project, tasksBoard: nextBoard };
      });

      return { ...prev, projects: nextProjects };
    });
  };

  const updateTaskBoardItem = (projectId, groupIndex, taskIndex, field, value) => {
    setData((prev) => {
      const nextProjects = prev.projects.map((project) => {
        if (project.id !== projectId) return project;

        const nextBoard = [...project.tasksBoard];
        const nextGroup = { ...nextBoard[groupIndex] };
        const nextTasks = [...nextGroup.tasks];

        nextTasks[taskIndex] = {
          ...nextTasks[taskIndex],
          [field]: value,
        };

        nextGroup.tasks = nextTasks;
        nextBoard[groupIndex] = nextGroup;

        return { ...project, tasksBoard: nextBoard };
      });

      return { ...prev, projects: nextProjects };
    });
  };

  const renderDashboard = () => (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in zoom-in-95 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/60 backdrop-blur-xl p-8 rounded-3xl border border-slate-800 shadow-2xl">
        <div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase italic">
            WorkSpace
          </h1>
          <p className="text-slate-400 font-medium mt-2">
            Hệ thống Quản lý Đa dự án K-Project
          </p>
        </div>

        <button
          onClick={() => {
            const newId = `p_${Date.now()}`;
            setData((prev) => ({
              projects: [
                createNewProject(newId, `CÔNG TRÌNH MỚI ${prev.projects.length + 1}`),
                ...prev.projects,
              ],
            }));
            setActiveProjectId(newId);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 shadow-lg shadow-blue-500/30 transition-all active:scale-95"
        >
          <Plus size={20} /> Thêm Công Trình Mới
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.projects.map((project) => (
          <div
            key={project.id}
            className="relative bg-white/5 backdrop-blur-md rounded-[2rem] p-8 border border-white/10 hover:border-blue-500/50 hover:bg-white/10 transition-all group flex flex-col h-full shadow-xl"
          >
            <button
              onClick={(event) => {
                event.stopPropagation();
                const confirmed = window.confirm(
                  `Bạn có chắc chắn muốn xóa dự án "${project.name}" không?\nHành động này không thể hoàn tác.`,
                );

                if (confirmed) {
                  setData((prev) => ({
                    ...prev,
                    projects: prev.projects.filter((p) => p.id !== project.id),
                  }));
                }
              }}
              className="absolute top-6 right-6 text-slate-500 hover:text-red-500 hover:bg-red-500/20 p-2 rounded-xl transition-all opacity-0 group-hover:opacity-100 z-10"
              title="Xóa công trình này"
            >
              <Trash2 size={20} />
            </button>

            <div className="flex items-center gap-4 mb-6 pr-10">
              <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-12 transition-transform shrink-0">
                <FolderGit2 className="text-white" size={24} />
              </div>
              <h3 className="text-2xl font-black text-white leading-tight uppercase line-clamp-2">
                {project.name}
              </h3>
            </div>

            <div className="space-y-4 mb-8 flex-1">
              <div className="flex items-center gap-3 text-slate-400 font-medium text-sm">
                <Calendar size={16} className="text-blue-400" />
                Ngày tạo: <span className="text-slate-200">{project.date}</span>
              </div>

              <div className="flex items-center gap-3 text-slate-400 font-medium text-sm">
                <UserCheck size={16} className="text-blue-400" />
                PM:{" "}
                <span className="text-slate-200">
                  {project.intro.pm.name || "Chưa cập nhật"}
                </span>
              </div>

              <div className="flex items-center gap-3 text-slate-400 font-medium text-sm">
                <MapPin size={16} className="text-blue-400" />
                <span className="truncate">
                  {project.intro.host.address || "Chưa có địa chỉ"}
                </span>
              </div>
            </div>

            <button
              onClick={() => setActiveProjectId(project.id)}
              className="w-full bg-white text-slate-900 hover:bg-blue-50 px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-colors mt-auto"
            >
              Mở Công Trình
            </button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTaskBoard = () => {
    if (!activeProject) return null;

    const groups = activeProject.tasksBoard || [];

    return (
      <div className="bg-white rounded-[2.5rem] p-6 md:p-10 shadow-xl border border-slate-100 min-h-[600px]">
        <div className="mb-10 text-center md:text-left">
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">
            Quản Lý Công Việc
          </h2>
          <p className="text-slate-500 font-medium mt-2">
            Hệ thống phân công và giám sát task thi công (Standard Board).
          </p>
        </div>

        <div className="space-y-10">
          {groups.map((group, groupIndex) => (
            <div
              key={group.id}
              className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200 group/board"
            >
              <div className={`${group.color} px-6 py-5 flex items-center justify-between`}>
                <div className="flex items-center gap-3 flex-1">
                  <button
                    onClick={() => {
                      const currentIndex = GROUP_COLORS.indexOf(group.color);
                      const nextIndex =
                        currentIndex === -1 ? 0 : (currentIndex + 1) % GROUP_COLORS.length;
                      updateTaskBoardGroup(
                        activeProject.id,
                        groupIndex,
                        "color",
                        GROUP_COLORS[nextIndex],
                      );
                    }}
                    className="w-5 h-5 rounded-full border-2 border-white/50 hover:scale-125 transition-transform bg-white/90"
                    title="Đổi màu nhóm"
                  />

                  <InlineInput
                    value={group.name}
                    onChange={(value) =>
                      updateTaskBoardGroup(activeProject.id, groupIndex, "name", value)
                    }
                    className="text-xl md:text-2xl font-black text-white placeholder:text-white/70 w-full uppercase tracking-wide"
                  />
                </div>

                <button
                  onClick={() => {
                    const nextBoard = groups.filter((g) => g.id !== group.id);
                    updateProjectField(activeProject.id, "tasksBoard", nextBoard);
                  }}
                  className="text-white/60 hover:text-white hover:bg-white/20 p-2 rounded-xl transition-colors"
                >
                  <Trash2 size={20} />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[1000px] border-collapse">
                  <thead>
                    <tr className="text-slate-400 text-[10px] font-black uppercase tracking-widest bg-slate-50 border-b border-slate-200">
                      <th className="py-4 px-6 w-1/4">Task phụ (Items)</th>
                      <th className="py-4 px-4 w-32 border-l border-slate-200">Phụ trách</th>
                      <th className="py-4 px-4 w-40 border-l border-slate-200">Hạn làm</th>
                      <th className="py-4 px-4 w-40 text-center border-l border-slate-200">
                        Trạng thái
                      </th>
                      <th className="py-4 px-4 border-l border-slate-200">
                        Cách giải quyết / Ghi chú
                      </th>
                      <th className="py-4 px-4 text-center w-24 border-l border-slate-200">
                        Đính kèm
                      </th>
                      <th className="py-4 px-4 text-center w-12" />
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {group.tasks.map((task, taskIndex) => (
                      <tr key={task.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6">
                          <InlineInput
                            value={task.name}
                            onChange={(value) =>
                              updateTaskBoardItem(
                                activeProject.id,
                                groupIndex,
                                taskIndex,
                                "name",
                                value,
                              )
                            }
                            className="font-bold text-slate-800 text-base w-full"
                            placeholder="Nhập tên task..."
                          />
                        </td>

                        <td className="py-4 px-4 border-l border-slate-100">
                          <div className="flex items-center gap-2">
                            <User size={14} className="text-slate-400" />
                            <InlineInput
                              value={task.assignee}
                              onChange={(value) =>
                                updateTaskBoardItem(
                                  activeProject.id,
                                  groupIndex,
                                  taskIndex,
                                  "assignee",
                                  value,
                                )
                              }
                              className="text-slate-600 font-medium text-sm w-full"
                              placeholder="Tên thợ..."
                            />
                          </div>
                        </td>

                        <td className="py-4 px-4 border-l border-slate-100">
                          <input
                            type="date"
                            value={task.dueDate || ""}
                            onChange={(event) =>
                              updateTaskBoardItem(
                                activeProject.id,
                                groupIndex,
                                taskIndex,
                                "dueDate",
                                event.target.value,
                              )
                            }
                            className="bg-transparent text-slate-600 font-bold text-sm outline-none w-full cursor-pointer"
                          />
                        </td>

                        <td className="py-4 px-4 border-l border-slate-100 text-center bg-slate-50/30">
                          <StatusSelector
                            value={task.status}
                            onChange={(value) =>
                              updateTaskBoardItem(
                                activeProject.id,
                                groupIndex,
                                taskIndex,
                                "status",
                                value,
                              )
                            }
                          />
                        </td>

                        <td className="py-4 px-4 border-l border-slate-100">
                          <InlineInput
                            value={task.solution}
                            onChange={(value) =>
                              updateTaskBoardItem(
                                activeProject.id,
                                groupIndex,
                                taskIndex,
                                "solution",
                                value,
                              )
                            }
                            className="text-slate-600 text-sm w-full italic"
                            placeholder="Thêm ghi chú/giải quyết..."
                          />
                        </td>

                        <td className="py-4 px-4 border-l border-slate-100 text-center">
                          <button
                            onClick={() => {
                              const url = window.prompt(
                                "Nhập URL hình ảnh/file đính kèm cho task này:",
                              );

                              if (url) {
                                const nextImages = [...(task.images || []), url];
                                updateTaskBoardItem(
                                  activeProject.id,
                                  groupIndex,
                                  taskIndex,
                                  "images",
                                  nextImages,
                                );
                              }
                            }}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:bg-blue-100 hover:text-blue-600 transition-colors relative"
                          >
                            <Paperclip size={16} />
                            {task.images?.length > 0 && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                                {task.images.length}
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() => {
                              const nextTasks = group.tasks.filter(
                                (currentTask) => currentTask.id !== task.id,
                              );
                              updateTaskBoardGroup(
                                activeProject.id,
                                groupIndex,
                                "tasks",
                                nextTasks,
                              );
                            }}
                            className="text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-50 border-t border-slate-200 px-6 py-3">
                <button
                  onClick={() => {
                    const nextTasks = [
                      ...group.tasks,
                      {
                        id: `t_${Date.now()}_${Math.random()}`,
                        name: "",
                        assignee: "",
                        dueDate: "",
                        status: "CHUA_LAM",
                        solution: "",
                        images: [],
                      },
                    ];
                    updateTaskBoardGroup(activeProject.id, groupIndex, "tasks", nextTasks);
                  }}
                  className="text-slate-500 hover:text-blue-600 font-bold text-sm flex items-center gap-2 transition-colors"
                >
                  <Plus size={16} /> Thêm Task Phụ
                </button>
              </div>
            </div>
          ))}

          <button
            onClick={() => {
              const newGroup = {
                id: `g_${Date.now()}`,
                name: "NHÓM CÔNG VIỆC MỚI",
                color: GROUP_COLORS[groups.length % GROUP_COLORS.length],
                tasks: [],
              };
              updateProjectField(activeProject.id, "tasksBoard", [...groups, newGroup]);
            }}
            className="w-full border-2 border-dashed border-slate-300 rounded-3xl p-6 flex items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/50 transition-all font-black uppercase tracking-widest text-sm"
          >
            <Plus size={24} className="mr-2" /> Thêm Nhóm Công Việc
          </button>
        </div>
      </div>
    );
  };

  const TabCoverStatic = ({ tabKey, title, desc }) => (
    <div className="relative h-48 md:h-64 rounded-3xl overflow-hidden mb-8 shadow-2xl group flex-shrink-0">
      <div
        className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
        style={{ backgroundImage: `url('${TAB_COVERS[tabKey]}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
      <div className="absolute inset-0 flex flex-col justify-end p-8">
        <h2 className="text-3xl md:text-5xl font-black text-white tracking-tighter uppercase italic drop-shadow-md">
          {title}
        </h2>
        <p className="text-slate-300 font-medium max-w-xl text-sm md:text-base mt-2">
          {desc}
        </p>
      </div>
    </div>
  );

  const renderProjectTabs = () => {
    if (!activeProject || !stats) return null;

    switch (activeTab) {
      case "congViec":
        return renderTaskBoard();

      case "baoGia": {
        const files = Array.isArray(activeProject.tabs.baoGia?.files)
          ? activeProject.tabs.baoGia.files
          : [];

        return (
          <div className="relative bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl border border-slate-100 min-h-[400px] overflow-hidden">
            <div
              className="absolute inset-0 bg-cover bg-center opacity-[0.04] pointer-events-none"
              style={{ backgroundImage: `url('${TAB_COVERS.baoGia}')` }}
            />

            <div className="relative z-10">
              <TabCoverStatic
                tabKey="baoGia"
                title="Thư mục Báo Giá"
                desc="Nơi lưu trữ và quản lý các tệp tin báo giá, hợp đồng."
              />

              <div className="flex flex-wrap gap-4 mb-10">
                <button
                  onClick={() =>
                    setTabItems(activeProject.id, "baoGia", "files", [
                      ...files,
                      {
                        id: `${Date.now()}_${Math.random()}`,
                        name: `Tai_lieu_bao_gia_${files.length + 1}.pdf`,
                        type: "file",
                      },
                    ])
                  }
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 shadow-lg shadow-blue-200 transition-all active:scale-95"
                >
                  <Plus size={18} /> Thêm File Báo Giá
                </button>

                <button
                  onClick={() => {
                    notify("Connecting to Google Drive...", "success");

                    window.setTimeout(() => {
                      const url = window.prompt(
                        "Paste your shared Google Drive file or folder URL here:",
                      );

                      if (url) {
                        setTabItems(activeProject.id, "baoGia", "files", [
                          ...files,
                          {
                            id: `${Date.now()}_${Math.random()}`,
                            name: "Google Drive Link",
                            type: "gdrive",
                            url,
                          },
                        ]);
                        notify("Google Drive link added.", "success");
                      }
                    }, 500);
                  }}
                  className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-3.5 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-3 transition-all shadow-lg"
                >
                  <ExternalLink size={18} /> Kết nối Google Drive
                </button>
              </div>

              <div className="grid gap-4">
                {files.map((file, index) => {
                  if (!file) return null;

                  const isGDrive = file.type === "gdrive";

                  return (
                    <div
                      key={file.id || index}
                      className="flex items-center justify-between p-5 md:p-6 bg-white/80 backdrop-blur-md rounded-2xl border border-slate-200 hover:border-blue-300 transition-all group shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`p-3 rounded-xl group-hover:scale-110 transition-transform shadow-sm ${
                            isGDrive
                              ? "bg-green-100 text-green-600"
                              : "bg-blue-100 text-blue-600"
                          }`}
                        >
                          {isGDrive ? <HardDrive size={22} /> : <FileText size={22} />}
                        </div>

                        <div className="flex flex-col">
                          <InlineInput
                            value={file.name}
                            onChange={(value) =>
                              updateTabItem(
                                activeProject.id,
                                "baoGia",
                                "files",
                                index,
                                "name",
                                value,
                              )
                            }
                            className="font-bold text-slate-800 md:text-lg w-full"
                          />

                          {isGDrive && file.url && (
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-blue-500 hover:underline mt-1 flex items-center gap-1"
                            >
                              <ExternalLink size={12} /> Mở liên kết Drive
                            </a>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          setTabItems(
                            activeProject.id,
                            "baoGia",
                            "files",
                            files.filter((item) => item?.id !== file.id),
                          )
                        }
                        className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors shrink-0"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  );
                })}

                {files.length === 0 && (
                  <p className="text-slate-500 italic text-center py-10 font-medium">
                    Chưa có tệp tin báo giá nào.
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      }

      case "listOrder": {
        const items = Array.isArray(activeProject.tabs.listOrder?.items)
          ? activeProject.tabs.listOrder.items
          : [];

        return (
          <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl border border-slate-100 overflow-x-auto">
            <TabCoverStatic
              tabKey="listOrder"
              title="Đặt Hàng Vật Tư"
              desc="Quản lý chi phí vật tư đầu vào. Hệ thống sẽ tự động tính toán tổng chi phí để báo cáo lợi nhuận."
            />

            <table className="w-full text-left min-w-[900px]">
              <thead>
                <tr className="text-slate-400 text-[11px] font-black uppercase tracking-widest border-b-2 border-slate-100">
                  <th className="pb-5 px-4 text-center w-16">Ảnh</th>
                  <th className="pb-5 px-4">Tên Vật Tư</th>
                  <th className="pb-5 px-4 w-28">Số lượng</th>
                  <th className="pb-5 px-4 w-32">Đơn giá ($)</th>
                  <th className="pb-5 px-4 w-36">Thành tiền ($)</th>
                  <th className="pb-5 px-4 text-center">Trạng thái</th>
                  <th className="pb-5 px-4 text-center w-16">Xóa</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => {
                  if (!item) return null;

                  const subTotal =
                    (Number(item?.qty) || 0) * (Number(item?.price) || 0);

                  return (
                    <tr
                      key={item.id || index}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="py-4 px-4 text-center">
                        <div
                          onClick={() => {
                            const url = window.prompt("Nhập URL ảnh vật tư:", item.image || "");
                            if (url !== null) {
                              updateTabItem(
                                activeProject.id,
                                "listOrder",
                                "items",
                                index,
                                "image",
                                url,
                              );
                            }
                          }}
                          className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-200 bg-cover bg-center border border-slate-200 transition-all overflow-hidden"
                          style={{
                            backgroundImage: item.image ? `url(${item.image})` : "none",
                          }}
                        >
                          {!item.image && <ImageIcon size={18} />}
                        </div>
                      </td>

                      <td className="py-4 px-4 font-bold text-slate-800">
                        <InlineInput
                          value={item.name}
                          onChange={(value) =>
                            updateTabItem(
                              activeProject.id,
                              "listOrder",
                              "items",
                              index,
                              "name",
                              value,
                            )
                          }
                          className="w-full"
                        />
                      </td>

                      <td className="py-4 px-4">
                        <InlineInput
                          type="number"
                          value={item.qty}
                          onChange={(value) =>
                            updateTabItem(
                              activeProject.id,
                              "listOrder",
                              "items",
                              index,
                              "qty",
                              value,
                            )
                          }
                          className="font-bold text-slate-600 w-full"
                        />
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1 font-bold text-slate-800">
                          <span>$</span>
                          <InlineInput
                            type="number"
                            value={item.price}
                            onChange={(value) =>
                              updateTabItem(
                                activeProject.id,
                                "listOrder",
                                "items",
                                index,
                                "price",
                                value,
                              )
                            }
                            className="w-full"
                          />
                        </div>
                      </td>

                      <td className="py-4 px-4 font-black text-blue-600">
                        ${subTotal.toLocaleString()}
                      </td>

                      <td className="py-4 px-4 text-center">
                        <StatusSelector
                          value={item.status}
                          onChange={(value) =>
                            updateTabItem(
                              activeProject.id,
                              "listOrder",
                              "items",
                              index,
                              "status",
                              value,
                            )
                          }
                        />
                      </td>

                      <td className="py-4 px-4 text-center">
                        <button
                          onClick={() =>
                            setTabItems(
                              activeProject.id,
                              "listOrder",
                              "items",
                              items.filter((currentItem) => currentItem?.id !== item.id),
                            )
                          }
                          className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-2"
                        >
                          <Trash2 size={20} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <button
              onClick={() =>
                setTabItems(activeProject.id, "listOrder", "items", [
                  ...items,
                  {
                    id: `${Date.now()}_${Math.random()}`,
                    name: "Vật tư mới...",
                    qty: 1,
                    price: 0,
                    image: "",
                    status: "CHUA_LAM",
                  },
                ])
              }
              className="mt-6 inline-flex items-center gap-2 bg-blue-50 text-blue-600 px-5 py-2.5 rounded-xl font-bold hover:bg-blue-100 transition-colors text-sm"
            >
              <Plus size={18} /> Thêm Vật Tư
            </button>
          </div>
        );
      }

      case "phatSinh": {
        const items = Array.isArray(activeProject.tabs.phatSinh?.items)
          ? activeProject.tabs.phatSinh.items
          : [];

        return (
          <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl border border-slate-100 overflow-x-auto">
            <TabCoverStatic
              tabKey="phatSinh"
              title="Chi Phí Phát Sinh"
              desc="Ghi nhận các thay đổi so với bản vẽ gốc và chi phí bù/trừ tương ứng."
            />

            <table className="w-full text-left min-w-[800px]">
              <thead>
                <tr className="text-slate-400 text-[11px] font-black uppercase tracking-widest border-b-2 border-slate-100">
                  <th className="pb-5 px-4">Nội dung thay đổi</th>
                  <th className="pb-5 px-4 w-36">Chi phí ($)</th>
                  <th className="pb-5 px-4">Ghi chú</th>
                  <th className="pb-5 px-4 text-center w-16">Ảnh</th>
                  <th className="pb-5 px-4 text-center w-16">Xóa</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {items.map((item, index) => {
                  if (!item) return null;

                  return (
                    <tr
                      key={item.id || index}
                      className="hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="py-5 px-4 font-bold text-red-600">
                        <InlineInput
                          value={item.change}
                          onChange={(value) =>
                            updateTabItem(
                              activeProject.id,
                              "phatSinh",
                              "items",
                              index,
                              "change",
                              value,
                            )
                          }
                          className="w-full"
                        />
                      </td>

                      <td className="py-5 px-4 font-black text-slate-800">
                        <div className="flex items-center gap-1">
                          <span>$</span>
                          <InlineInput
                            type="number"
                            value={item.cost}
                            onChange={(value) =>
                              updateTabItem(
                                activeProject.id,
                                "phatSinh",
                                "items",
                                index,
                                "cost",
                                value,
                              )
                            }
                            className="w-full text-lg"
                          />
                        </div>
                      </td>

                      <td className="py-5 px-4">
                        <InlineInput
                          value={item.note}
                          onChange={(value) =>
                            updateTabItem(
                              activeProject.id,
                              "phatSinh",
                              "items",
                              index,
                              "note",
                              value,
                            )
                          }
                          className="text-slate-500 font-medium w-full"
                          placeholder="Lý do..."
                        />
                      </td>

                      <td className="py-5 px-4 text-center">
                        <div
                          onClick={() => {
                            const url = window.prompt("Nhập URL ảnh:", item.image || "");
                            if (url !== null) {
                              updateTabItem(
                                activeProject.id,
                                "phatSinh",
                                "items",
                                index,
                                "image",
                                url,
                              );
                            }
                          }}
                          className="w-10 h-10 mx-auto rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-200 bg-cover bg-center overflow-hidden border border-slate-200"
                          style={{
                            backgroundImage: item.image ? `url(${item.image})` : "none",
                          }}
                        >
                          {!item.image && <ImageIcon size={16} />}
                        </div>
                      </td>

                      <td className="py-5 px-4 text-center">
                        <button
                          onClick={() =>
                            setTabItems(
                              activeProject.id,
                              "phatSinh",
                              "items",
                              items.filter((currentItem) => currentItem?.id !== item.id),
                            )
                          }
                          className="text-slate-300 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={20} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <button
              onClick={() =>
                setTabItems(activeProject.id, "phatSinh", "items", [
                  ...items,
                  {
                    id: `${Date.now()}_${Math.random()}`,
                    change: "Thay đổi mới...",
                    cost: 0,
                    note: "",
                    image: "",
                  },
                ])
              }
              className="mt-6 inline-flex items-center gap-2 bg-red-50 text-red-600 px-5 py-2.5 rounded-xl font-bold hover:bg-red-100 transition-colors text-sm"
            >
              <Plus size={18} /> Thêm Phát Sinh
            </button>
          </div>
        );
      }

      case "ghiChu": {
        const notes = Array.isArray(activeProject.tabs.ghiChu?.notes)
          ? activeProject.tabs.ghiChu.notes
          : [];

        return (
          <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl border border-slate-100 min-h-[400px]">
            <TabCoverStatic
              tabKey="ghiChu"
              title="Ghi Chú & Nhắc Việc"
              desc="Lưu lại các ghi chú quan trọng từ chủ nhà hoặc các lưu ý kỹ thuật cần ghi nhớ."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {notes.map((note, index) => {
                if (!note) return null;

                return (
                  <div
                    key={note.id || index}
                    className="bg-yellow-50/80 rounded-3xl p-6 border border-yellow-200 relative group shadow-sm hover:shadow-md transition-shadow"
                  >
                    <button
                      onClick={() =>
                        setTabItems(
                          activeProject.id,
                          "ghiChu",
                          "notes",
                          notes.filter((currentNote) => currentNote?.id !== note.id),
                        )
                      }
                      className="absolute top-4 right-4 text-yellow-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity bg-white p-1.5 rounded-lg shadow-sm"
                    >
                      <Trash2 size={18} />
                    </button>

                    <div className="flex items-center gap-2 text-xs font-black text-yellow-700 uppercase tracking-widest mb-4">
                      <Calendar size={14} />
                      <input
                        type="date"
                        value={note.date || ""}
                        onChange={(event) =>
                          updateTabItem(
                            activeProject.id,
                            "ghiChu",
                            "notes",
                            index,
                            "date",
                            event.target.value,
                          )
                        }
                        className="bg-transparent focus:outline-none"
                      />
                    </div>

                    <textarea
                      value={note.content || ""}
                      onChange={(event) =>
                        updateTabItem(
                          activeProject.id,
                          "ghiChu",
                          "notes",
                          index,
                          "content",
                          event.target.value,
                        )
                      }
                      className="w-full bg-transparent text-slate-800 font-medium leading-relaxed resize-none h-32 focus:outline-none placeholder:text-yellow-400"
                      placeholder="Nhập nội dung ghi chú ở đây..."
                    />
                  </div>
                );
              })}

              <button
                onClick={() =>
                  setTabItems(activeProject.id, "ghiChu", "notes", [
                    {
                      id: `${Date.now()}_${Math.random()}`,
                      content: "",
                      date: new Date().toISOString().split("T")[0],
                    },
                    ...notes,
                  ])
                }
                className="border-2 border-dashed border-yellow-300 rounded-3xl p-8 flex flex-col items-center justify-center text-yellow-500 hover:text-yellow-600 hover:border-yellow-400 hover:bg-yellow-50 transition-all min-h-[200px]"
              >
                <Plus size={40} className="mb-2" />
                <span className="font-bold uppercase tracking-widest text-xs">
                  Thêm Ghi Chú
                </span>
              </button>
            </div>
          </div>
        );
      }

      case "final": {
        const finalData = activeProject.tabs.final || {};
        const isProfit = stats.loiNhuan >= 0;

        return (
          <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-xl border border-slate-100">
            <TabCoverStatic
              tabKey="final"
              title="Dashboard Lời / Lỗ"
              desc="Báo cáo tài chính tổng hợp lợi nhuận tự động dựa trên hợp đồng và các chi phí thực tế."
            />

            <div className="grid lg:grid-cols-3 gap-8 mt-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-slate-50 rounded-3xl p-6 md:p-8 border border-slate-200">
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-3 border-b border-slate-200 pb-4">
                    <Calculator className="text-blue-600" size={26} /> Chi Tiết Phép Tính
                  </h3>

                  <div className="space-y-5">
                    <div className="flex justify-between items-center group">
                      <span className="text-slate-600 font-bold">
                        1. Tổng Thu (Hợp đồng)
                      </span>

                      <div className="flex items-center gap-2 bg-blue-100 px-4 py-2 rounded-xl border border-blue-200 text-blue-700">
                        <span className="font-black">$</span>
                        <input
                          type="number"
                          value={finalData.tongThu ?? ""}
                          onChange={(event) =>
                            updateProjectField(
                              activeProject.id,
                              "tabs.final.tongThu",
                              event.target.value,
                            )
                          }
                          className="bg-transparent w-32 font-black text-right outline-none"
                        />
                      </div>
                    </div>

                    <div className="pl-4 space-y-3">
                      <p className="font-bold text-slate-400 uppercase text-[10px] tracking-widest">
                        Các Khoản Chi
                      </p>

                      <div className="flex justify-between items-center py-2">
                        <span className="text-slate-500 font-medium">
                          - Tiền vật tư (Tự động)
                        </span>
                        <span className="text-slate-800 font-bold">
                          ${stats.vatTuTotal.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-2 border-t border-slate-200 border-dashed">
                        <span className="text-slate-500 font-medium">
                          - Tiền phát sinh (Tự động)
                        </span>
                        <span className="text-slate-800 font-bold">
                          ${stats.phatSinhTotal.toLocaleString()}
                        </span>
                      </div>

                      <div className="flex justify-between items-center py-2 border-t border-slate-200 border-dashed">
                        <span className="text-slate-500 font-medium">
                          - Tiền nhân công (Cố định)
                        </span>

                        <div className="flex items-center gap-1 text-slate-800 font-bold">
                          <span>$</span>
                          <input
                            type="number"
                            value={finalData.nhanCong ?? ""}
                            onChange={(event) =>
                              updateProjectField(
                                activeProject.id,
                                "tabs.final.nhanCong",
                                event.target.value,
                              )
                            }
                            className="bg-transparent w-24 text-right outline-none border-b border-slate-300 focus:border-blue-500 transition-colors"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl flex items-center gap-5">
                  <div className="p-4 bg-blue-600 rounded-2xl shadow-lg">
                    <Wallet size={32} />
                  </div>
                  <div>
                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-1">
                      Tổng chi phí thực tế
                    </p>
                    <h4 className="text-4xl font-black">
                      ${stats.tongChi.toLocaleString()}
                    </h4>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-1">
                <div
                  className={`h-full rounded-3xl p-8 flex flex-col justify-center items-center text-center border-4 transition-colors ${
                    isProfit ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                  }`}
                >
                  <p
                    className={`font-black uppercase tracking-widest text-xs mb-6 ${
                      isProfit ? "text-green-700" : "text-red-700"
                    }`}
                  >
                    Lợi Nhuận Dự Kiến
                  </p>

                  <div
                    className={`p-5 rounded-full mb-6 ${
                      isProfit ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                    }`}
                  >
                    {isProfit ? <TrendingUp size={48} /> : <TrendingDown size={48} />}
                  </div>

                  <h2
                    className={`text-5xl font-black mb-4 break-all ${
                      isProfit ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    ${stats.loiNhuan.toLocaleString()}
                  </h2>

                  <div
                    className={`px-4 py-2 rounded-xl font-bold text-sm ${
                      isProfit ? "bg-green-600 text-white" : "bg-red-600 text-white"
                    }`}
                  >
                    {isProfit ? "DỰ ÁN CÓ LÃI" : "CẢNH BÁO LỖ"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-800 via-slate-950 to-black font-sans selection:bg-blue-500/30 selection:text-white pb-20">
      <nav className="fixed top-0 w-full z-50 px-4 md:px-6 py-4">
        <div className="max-w-7xl mx-auto bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl px-4 md:px-6 h-16 md:h-20 flex items-center justify-between shadow-2xl">
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => setActiveProjectId(null)}
          >
            <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 group-hover:scale-105 transition-transform">
              <HardDrive className="text-white" size={24} />
            </div>
            <span className="text-xl md:text-2xl font-black text-white tracking-tighter uppercase italic hidden sm:block">
              K-Project
            </span>
          </div>

          {activeProjectId && (
            <button
              onClick={() => setActiveProjectId(null)}
              className="hidden md:flex items-center gap-2 text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg font-bold text-sm transition-all"
            >
              <LayoutDashboard size={16} /> Danh Sách Dự Án
            </button>
          )}

          <button
            onClick={handleSaveAndShare}
            disabled={loading}
            className="bg-white text-slate-900 hover:bg-blue-50 px-4 md:px-6 py-2.5 rounded-xl font-black uppercase text-xs flex items-center gap-2 transition-all shadow-lg disabled:opacity-70"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Save size={16} />
            )}
            <span className="hidden md:inline">{loading ? "Đang lưu..." : "Lưu & Chia sẻ"}</span>
          </button>
        </div>
      </nav>

      <div className="pt-28 md:pt-36 px-4 md:px-6">
        {!activeProjectId && renderDashboard()}

        {activeProjectId && activeProject && (
          <div className="max-w-7xl mx-auto space-y-8 md:space-y-12 animate-in slide-in-from-bottom-5 fade-in duration-500">
            <button
              onClick={() => setActiveProjectId(null)}
              className="md:hidden flex items-center gap-2 text-slate-400 font-bold mb-4"
            >
              <ChevronLeft size={20} /> Trở về
            </button>

            <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl p-6 md:p-8 border border-slate-800 shadow-2xl">
              <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <h1 className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 tracking-tighter uppercase w-full">
                    <InlineInput
                      value={activeProject.name}
                      onChange={(value) => updateProjectField(activeProject.id, "name", value)}
                      className="w-full"
                      placeholder="TÊN DỰ ÁN..."
                    />
                  </h1>

                  <div className="flex items-center gap-3 bg-white/5 w-fit px-5 py-2 rounded-full border border-white/5">
                    <Calendar className="text-blue-400" size={16} />
                    <InlineInput
                      type="date"
                      value={activeProject.date}
                      onChange={(value) => updateProjectField(activeProject.id, "date", value)}
                      className="text-slate-200 font-bold tracking-widest uppercase text-sm outline-none bg-transparent"
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t lg:border-t-0 lg:border-l border-slate-700/50 pt-6 lg:pt-0 lg:pl-8">
                  <div className="flex items-center gap-3 group">
                    <UserCheck
                      className="text-slate-500 group-hover:text-blue-400 transition-colors"
                      size={18}
                    />
                    <InlineInput
                      value={activeProject.intro.pm.name}
                      onChange={(value) =>
                        updateProjectField(activeProject.id, "intro.pm.name", value)
                      }
                      placeholder="Tên Quản lý (PM)..."
                      className="text-slate-200 font-bold text-sm w-full"
                    />
                  </div>

                  <div className="flex items-center gap-3 group">
                    <MapPin
                      className="text-slate-500 group-hover:text-blue-400 transition-colors"
                      size={18}
                    />
                    <InlineInput
                      value={activeProject.intro.host.address}
                      onChange={(value) =>
                        updateProjectField(activeProject.id, "intro.host.address", value)
                      }
                      placeholder="Địa chỉ thi công..."
                      className="text-slate-200 font-bold text-sm w-full"
                    />
                  </div>

                  <div className="flex items-center gap-3 group">
                    <Phone
                      className="text-slate-500 group-hover:text-blue-400 transition-colors"
                      size={18}
                    />
                    <InlineInput
                      value={activeProject.intro.host.phone}
                      onChange={(value) =>
                        updateProjectField(activeProject.id, "intro.host.phone", value)
                      }
                      placeholder="SĐT Liên hệ..."
                      className="text-slate-200 font-bold text-sm w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex overflow-x-auto gap-2 p-2 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl scrollbar-hide shadow-2xl">
              {[
                { id: "congViec", label: "Công Việc", icon: LayoutDashboard },
                { id: "baoGia", label: "Báo Giá", icon: FileText },
                { id: "listOrder", label: "Vật Tư", icon: HardDrive },
                { id: "phatSinh", label: "Phát Sinh", icon: AlertCircle },
                { id: "ghiChu", label: "Ghi Chú", icon: Info },
                { id: "final", label: "Final (Lời/Lỗ)", icon: TrendingUp },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 md:gap-3 px-5 md:px-8 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest shrink-0 transition-all ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white shadow-lg"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <tab.icon size={16} /> {tab.label}
                </button>
              ))}
            </div>

            <div className="animate-in slide-in-from-bottom-5 fade-in duration-500">
              {renderProjectTabs()}
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-5 fade-in">
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl border ${
              toast.type === "success"
                ? "bg-green-600 border-green-500 text-white"
                : "bg-red-600 border-red-500 text-white"
            } font-bold text-sm`}
          >
            {toast.type === "success" ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
            {toast.msg}
            <button onClick={() => setToast(null)} className="ml-4 hover:opacity-70">
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}