import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Mail, Calendar, Eye, Bookmark, MessageSquare, 
  Tag, Clock, Edit3, Trash2, ArrowLeft, LogOut, Check, 
  ChevronDown, ChevronUp, Shield, Sparkles, Upload 
} from 'lucide-react';
import { Article, Category } from '../types';
import AvatarDisplay from './AvatarDisplay';

interface UserProfileProps {
  currentUserEmail: string;
  onLogout: () => void;
  onClose: () => void;
  onTabChange: (tab: 'home' | 'bookmarks' | 'analytics' | 'ingestion' | 'profile' | 'settings' | 'admin') => void;
  onArticleClick?: (article: Article) => void;
}

const AVATAR_GRADIENTS: Record<string, string> = {
  red: 'bg-gradient-to-br from-red-500 to-rose-900',
  blue: 'bg-gradient-to-br from-blue-500 to-indigo-900',
  emerald: 'bg-gradient-to-br from-emerald-500 to-teal-900',
  purple: 'bg-gradient-to-br from-purple-500 to-fuchsia-900',
  amber: 'bg-gradient-to-br from-amber-500 to-orange-900',
  slate: 'bg-gradient-to-br from-slate-500 to-slate-900',
};

export default function UserProfile({
  currentUserEmail,
  onLogout,
  onClose,
  onTabChange,
  onArticleClick,
}: UserProfileProps) {
  // Loading & Data states
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [bookmarkedArticles, setBookmarkedArticles] = useState<Article[]>([]);
  
  // Drag-and-drop file upload states
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit Profile Mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editColor, setEditColor] = useState('red');
  const [editType, setEditType] = useState('gradient');
  const [editCustomUrl, setEditCustomUrl] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile fields read from LocalStorage
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarColor, setAvatarColor] = useState('red');
  const [avatarType, setAvatarType] = useState('gradient');
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [joinedAt, setJoinedAt] = useState('');
  const [followedCategories, setFollowedCategories] = useState<string[]>([]);
  const [articlesReadCount, setArticlesReadCount] = useState(0);
  const [commentsPostedCount, setCommentsPostedCount] = useState(0);

  // Sync state with LocalStorage
  useEffect(() => {
    // Member since date
    let joined = localStorage.getItem('beyondinsight_joined_at');
    if (!joined) {
      joined = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      localStorage.setItem('beyondinsight_joined_at', joined);
    }
    setJoinedAt(joined);

    // Profile Details
    const namePart = currentUserEmail.split('@')[0];
    const defaultName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
    const savedName = localStorage.getItem('beyondinsight_display_name') || defaultName;
    const savedBio = localStorage.getItem('beyondinsight_bio') || 'Passionate reader exploring deep global analytics and live stories on Beyond Insight.';
    const savedColor = localStorage.getItem('beyondinsight_avatar_color') || 'red';
    const savedType = localStorage.getItem('beyondinsight_avatar_type') || 'gradient';
    const savedCustomUrl = localStorage.getItem('beyondinsight_custom_avatar_url') || '';

    setDisplayName(savedName);
    setBio(savedBio);
    setAvatarColor(savedColor);
    setAvatarType(savedType);
    setCustomAvatarUrl(savedCustomUrl);

    // Initial edit states
    setEditName(savedName);
    setEditBio(savedBio);
    setEditColor(savedColor);
    setEditType(savedType);
    setEditCustomUrl(savedCustomUrl);

    // Followed categories
    const followed = JSON.parse(localStorage.getItem('beyondinsight_followed_categories') || '[]');
    setFollowedCategories(followed);

    // Stats
    const readArticles = JSON.parse(localStorage.getItem('beyondinsight_articles_read') || '[]');
    setArticlesReadCount(readArticles.length);

    const commentsCount = Number(localStorage.getItem('beyondinsight_comments_posted') || '0');
    setCommentsPostedCount(commentsCount);

    // Load full profile details from APIs
    loadProfileData(savedName);
  }, [currentUserEmail]);

  // Fetch bookmarks & categories & comments count
  const loadProfileData = async (nameToUse?: string) => {
    setLoading(true);
    try {
      // 1. Fetch categories
      const catRes = await fetch('/api/categories');
      let catData: Category[] = [];
      if (catRes.ok) {
        catData = await catRes.json();
        setCategories(catData);
      }

      // 2. Fetch bookmarks for the real logged-in user!
      const bookmarkRes = await fetch(`/api/bookmarks/${encodeURIComponent(currentUserEmail)}`);
      let bookmarks: Article[] = [];
      if (bookmarkRes.ok) {
        bookmarks = await bookmarkRes.json();
        setBookmarkedArticles(bookmarks);
      }

      // 3. Fetch real comment count from the server!
      const targetName = nameToUse || displayName || currentUserEmail.split('@')[0];
      const commentsRes = await fetch(`/api/comments/user/${encodeURIComponent(targetName)}/count`);
      if (commentsRes.ok) {
        const commData = await commentsRes.json();
        setCommentsPostedCount(commData.count);
        localStorage.setItem('beyondinsight_comments_posted', String(commData.count));
      }
    } catch (err) {
      console.error('Failed to load full profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Profile save helper
  const handleSaveProfile = () => {
    localStorage.setItem('beyondinsight_display_name', editName);
    localStorage.setItem('beyondinsight_bio', editBio);
    localStorage.setItem('beyondinsight_avatar_color', editColor);
    localStorage.setItem('beyondinsight_avatar_type', editType);
    localStorage.setItem('beyondinsight_custom_avatar_url', editCustomUrl);

    setDisplayName(editName);
    setBio(editBio);
    setAvatarColor(editColor);
    setAvatarType(editType);
    setCustomAvatarUrl(editCustomUrl);

    setSaveSuccess(true);
    
    // Reload comments count and stats with the new display name
    loadProfileData(editName);

    setTimeout(() => {
      setSaveSuccess(false);
      setIsEditing(false);
    }, 1200);
  };

  // File processing and Drag-and-Drop helpers
  const processFile = (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      alert('File size exceeds the 2MB limit. Please upload a smaller image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setEditCustomUrl(base64);
      setEditType('custom');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  // Follow/unfollow category toggle
  const toggleFollowCategory = (categorySlug: string) => {
    let updated = [...followedCategories];
    if (updated.includes(categorySlug)) {
      updated = updated.filter(s => s !== categorySlug);
    } else {
      updated.push(categorySlug);
    }
    setFollowedCategories(updated);
    localStorage.setItem('beyondinsight_followed_categories', JSON.stringify(updated));
  };

  // Favorite Category calculation (most frequent category name from bookmarked articles)
  const getFavoriteCategory = () => {
    if (bookmarkedArticles.length === 0) return '—';
    const counts: Record<string, number> = {};
    bookmarkedArticles.forEach((art) => {
      if (art.categoryName) {
        counts[art.categoryName] = (counts[art.categoryName] || 0) + 1;
      }
    });
    let maxCat = '—';
    let maxCount = 0;
    Object.entries(counts).forEach(([cat, count]) => {
      if (count > maxCount) {
        maxCount = count;
        maxCat = cat;
      }
    });
    return maxCat;
  };

  const initials = currentUserEmail ? currentUserEmail.charAt(0).toUpperCase() : 'B';

  return (
    <div id="user-profile-section" className="max-w-3xl mx-auto px-4 py-8">
      {/* Back to main portal navigation */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={onClose}
          className="flex items-center gap-2 text-xs font-mono font-bold text-slate-500 hover:text-slate-900 uppercase tracking-wider bg-slate-100 hover:bg-slate-200/80 px-3.5 py-2 rounded-xl transition duration-200 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back To Reader
        </button>
        <span className="text-[10px] font-mono font-black text-rose-600 tracking-widest uppercase bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-full flex items-center gap-1">
          <Sparkles className="h-3 w-3 animate-pulse" />
          VERIFIED IDENTITY
        </span>
      </div>

      {loading ? (
        <div className="py-32 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-mono">Assembling user intelligence dashboard...</p>
        </div>
      ) : (
        <div className="space-y-8 animate-fade-in">
          
          {/* Section 1 & 6: Profile Header Card / Edit Profile Inline Mode */}
          {isEditing ? (
            <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 shadow-md transition-all duration-300">
              <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-5 flex items-center gap-1.5">
                <Edit3 className="h-4 w-4 text-slate-900" />
                Customize Professional Bio & Identity
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Display Name (Max 40 Characters)
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-1 flex justify-between">
                    <span>Professional Bio (Max 160 Characters)</span>
                    <span className={editBio.length > 150 ? 'text-red-500' : 'text-slate-400'}>
                      {editBio.length}/160
                    </span>
                  </label>
                  <textarea
                    maxLength={160}
                    rows={3}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm text-slate-600 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Avatar Style & Personalization
                  </label>
                  
                  {/* Selector Tabs */}
                  <div className="flex bg-slate-100 p-1 rounded-xl mb-4 text-xs font-semibold text-slate-600">
                    <button
                      type="button"
                      onClick={() => setEditType('animated_male')}
                      className={`flex-1 py-1.5 rounded-lg transition-all ${editType === 'animated_male' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'}`}
                    >
                      Male Avatar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditType('animated_female')}
                      className={`flex-1 py-1.5 rounded-lg transition-all ${editType === 'animated_female' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'}`}
                    >
                      Female Avatar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditType('custom')}
                      className={`flex-1 py-1.5 rounded-lg transition-all ${editType === 'custom' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'}`}
                    >
                      Custom Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditType('gradient')}
                      className={`flex-1 py-1.5 rounded-lg transition-all ${editType === 'gradient' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'}`}
                    >
                      Gradient Colors
                    </button>
                  </div>

                  {/* Tab contents */}
                  {editType === 'animated_male' && (
                    <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <AvatarDisplay type="animated_male" initials={initials} className="w-16 h-16 rounded-xl shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Animated Male Reader</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Subtle head movement, breathing, blinking eyes, and designer reader glasses.</p>
                      </div>
                    </div>
                  )}

                  {editType === 'animated_female' && (
                    <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <AvatarDisplay type="animated_female" initials={initials} className="w-16 h-16 rounded-xl shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Animated Female Reader</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">Bobbing hair animation, golden necklace, glowing glasses, blushing cheeks, and a warm smile.</p>
                      </div>
                    </div>
                  )}

                  {editType === 'custom' && (
                    <div 
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      onClick={triggerFileSelect}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
                        dragActive 
                          ? 'border-rose-500 bg-rose-50/40' 
                          : editCustomUrl 
                            ? 'border-emerald-300 bg-emerald-50/20' 
                            : 'border-slate-200 hover:border-slate-300 bg-slate-50'
                      }`}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden" 
                      />
                      {editCustomUrl ? (
                        <div className="flex flex-col items-center gap-2">
                          <AvatarDisplay type="custom" customUrl={editCustomUrl} initials={initials} className="w-16 h-16 rounded-xl shadow-md" />
                          <p className="text-xs font-bold text-slate-800">Image successfully processed!</p>
                          <p className="text-[10px] text-slate-400">Click or drag & drop a new photo to replace it (max 2MB).</p>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-slate-500">
                          <Upload className="h-6 w-6 text-slate-400 animate-bounce" />
                          <p className="text-xs font-bold text-slate-700">Drag & drop your profile image here</p>
                          <p className="text-[10px] text-slate-400">or click to browse your personal device gallery (JPG, PNG, WebP)</p>
                        </div>
                      )}
                    </div>
                  )}

                  {editType === 'gradient' && (
                    <div className="grid grid-cols-6 gap-2">
                      {Object.keys(AVATAR_GRADIENTS).map((colorKey) => (
                        <button
                          key={colorKey}
                          type="button"
                          onClick={() => setEditColor(colorKey)}
                          className={`h-10 rounded-xl ${AVATAR_GRADIENTS[colorKey]} relative flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer shadow-sm`}
                        >
                          {editColor === colorKey && (
                            <div className="absolute inset-0 border-2 border-slate-950 rounded-xl flex items-center justify-center bg-black/10">
                              <Check className="h-5 w-5 text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    onClick={handleSaveProfile}
                    disabled={saveSuccess}
                    className="bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl hover:bg-slate-800 transition duration-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {saveSuccess ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        SUCCESS ✓
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setEditName(displayName);
                      setEditBio(bio);
                      setEditColor(avatarColor);
                      setEditType(avatarType);
                      setEditCustomUrl(customAvatarUrl);
                      setIsEditing(false);
                    }}
                    className="bg-slate-100 text-slate-500 text-xs font-mono font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl hover:bg-slate-200 transition duration-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950 text-white rounded-3xl p-6 relative overflow-hidden border border-slate-800 shadow-xl">
              {/* Subtle visual radial red spot */}
              <div className="absolute -top-12 -right-12 w-48 h-48 bg-rose-600/10 blur-[64px] rounded-full" />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
                <div className="flex items-center gap-4.5">
                  <AvatarDisplay 
                    type={avatarType} 
                    customUrl={customAvatarUrl} 
                    gradientColor={avatarColor} 
                    initials={initials} 
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-lg shadow-black/30 shrink-0" 
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-black font-serif-headline tracking-tight">
                        {displayName}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{currentUserEmail}</p>
                    <p className="text-[10px] text-slate-500 font-mono mt-1.5 flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-rose-500" />
                      MEMBER SINCE {joinedAt.toUpperCase()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-col items-start gap-2 sm:items-end">
                  <div className="flex items-center gap-1.5">
                    <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-500/20 uppercase tracking-wider">
                      Verified Reader
                    </span>
                    <span className="bg-rose-500/10 text-rose-400 text-[9px] font-mono font-bold px-2.5 py-1 rounded-full border border-rose-500/20 uppercase tracking-wider">
                      BI PRO
                    </span>
                  </div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="text-[10px] font-mono font-black text-slate-300 hover:text-white uppercase tracking-wider mt-1 border border-slate-700 hover:border-slate-400 bg-white/5 hover:bg-white/10 px-3.5 py-1.5 rounded-lg transition duration-200 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </div>
              </div>

              {bio && (
                <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-300 leading-relaxed max-w-2xl">
                  {bio}
                </div>
              )}
            </div>
          )}

          {/* Section 2: Reading Stats Row */}
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-1.5">
              📊 Analytics Insights Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-sm flex items-center gap-3.5">
                <div className="bg-blue-50 border border-blue-100 p-2.5 rounded-xl text-blue-600">
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Articles Read</p>
                  <p className="text-lg font-black text-slate-800 mt-0.5">{articlesReadCount}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-sm flex items-center gap-3.5">
                <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-xl text-amber-600">
                  <Bookmark className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Saved Stories</p>
                  <p className="text-lg font-black text-slate-800 mt-0.5">{bookmarkedArticles.length}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-sm flex items-center gap-3.5">
                <div className="bg-purple-50 border border-purple-100 p-2.5 rounded-xl text-purple-600">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Comments</p>
                  <p className="text-lg font-black text-slate-800 mt-0.5">{commentsPostedCount}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 shadow-sm flex items-center gap-3.5">
                <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-emerald-600">
                  <Tag className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Fav Category</p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1 line-clamp-1 truncate">
                    {getFavoriteCategory().toUpperCase()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: Interests / Followed Categories */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <Tag className="h-4 w-4 text-rose-500" />
                  Your Followed Interests
                </h3>
                <p className="text-[9px] text-slate-400 font-mono mt-0.5">WE'LL HIGHLIGHT ARTICLES FROM THESE PREFERRED NEWS FIELDS</p>
              </div>
              <span className="text-[10px] font-mono text-slate-400 uppercase font-semibold">
                {followedCategories.length} FOLLOWED
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const isFollowed = followedCategories.includes(cat.slug);
                return (
                  <button
                    key={cat.id}
                    onClick={() => toggleFollowCategory(cat.slug)}
                    className={`px-3 py-1.5 text-xs font-mono font-bold uppercase rounded-xl transition-all duration-200 cursor-pointer ${
                      isFollowed
                        ? 'bg-rose-600 text-white shadow-sm border border-rose-600 scale-102'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {isFollowed ? '✓ ' : ''}{cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 4: Saved Bookmarks Preview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <Bookmark className="h-4 w-4 text-amber-500" />
                Saved Bookmarks Preview
              </h3>
              {bookmarkedArticles.length > 0 && (
                <button
                  onClick={() => onTabChange('bookmarks')}
                  className="text-[10px] font-mono font-black text-indigo-600 hover:text-indigo-800 uppercase tracking-wider cursor-pointer"
                >
                  View All ({bookmarkedArticles.length})
                </button>
              )}
            </div>

            {bookmarkedArticles.length === 0 ? (
              <div className="py-6 text-center border-2 border-dashed border-slate-100 rounded-xl">
                <Bookmark className="h-8 w-8 text-slate-300 mx-auto stroke-1" />
                <p className="text-xs text-slate-400 font-mono mt-2">No bookmarks saved yet. Explore stories to save favorites!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {bookmarkedArticles.slice(0, 3).map((art) => (
                  <div
                    key={art.id}
                    onClick={() => onArticleClick?.(art)}
                    className="flex gap-3 p-2 hover:bg-slate-50 rounded-xl transition duration-200 cursor-pointer border border-transparent hover:border-slate-100"
                  >
                    <img
                      src={art.coverImage}
                      alt={art.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-cover rounded-lg bg-slate-100 shrink-0 border border-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="bg-slate-100 text-slate-600 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-md uppercase">
                        {art.categoryName}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-1 mt-1 hover:text-rose-600 transition-colors">
                        {art.title}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">{art.sourceName} • {new Date(art.publishedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 7: Danger Zone */}
          <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-6">
            <h4 className="text-[10px] font-mono font-black uppercase tracking-widest text-rose-600 mb-4 flex items-center gap-1.5">
              ⚠️ Sensitive Account & Policy Actions
            </h4>
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-800">Terminate Active Platform Session</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">YOUR BOOKMARKS WILL PERSIST SAFELY ON THE BACKEND FOR FUTURE ACCESS</p>
              </div>
              <button
                onClick={onLogout}
                className="border border-slate-300 hover:border-slate-800 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 text-[10px] font-mono font-bold uppercase px-4 py-2 rounded-xl transition duration-200 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-slate-500" />
                Sign Out Account
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
