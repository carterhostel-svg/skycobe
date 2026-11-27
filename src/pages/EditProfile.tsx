import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { ChevronLeft, Save, User, Phone, BookOpen, Layers, Camera, Image, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PageHeader } from '../components/layout/PageHeader';
import { PhotoModal } from '../components/profile/PhotoModal';

export const EditProfile: React.FC = () => {
  const { user, profile, refreshProfile, showToast } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCompleting = searchParams.get('complete') === 'true';
  const role = user?.user_metadata?.account_type || profile?.role || 'student';

  const [isLoading, setIsLoading] = useState(false);
  const [photoModalState, setPhotoModalState] = useState<{
    isOpen: boolean;
    type: 'avatar' | 'cover';
  }>({
    isOpen: false,
    type: 'avatar',
  });

  const [coverUrl, setCoverUrl] = useState<string>(
    profile?.cover_url || user?.user_metadata?.cover_url || "/src/assets/images/campus_quad_cover_1793064715898.jpg"
  );
  const [avatarUrl, setAvatarUrl] = useState<string>(
    profile?.avatar_url || user?.user_metadata?.avatar_url || "/src/assets/images/student_alex_avatar_1793064702975.jpg"
  );

  // Extend basic schema based on role
  const baseSchema = z.object({
    firstName: z.string().min(2, { message: "First name is required" }),
    lastName: z.string().min(2, { message: "Last name is required" }),
    phone: z.string().min(6, { message: "Valid phone number is required" }),
  });

  const studentSchema = baseSchema.extend({
    university: z.string().min(2, { message: "University is required" }),
    level: z.string().min(1, { message: "Level is required" }),
  });

  const schema = role === 'manager' ? baseSchema : studentSchema;
  type FormValues = z.infer<typeof schema>;

  // Initialize names correctly (Google auth puts full_name and sometimes first/last name)
  let initialFirstName = profile?.first_name || user?.user_metadata?.first_name || '';
  let initialLastName = profile?.last_name || user?.user_metadata?.last_name || '';

  if (!initialFirstName && (profile?.full_name || user?.user_metadata?.full_name)) {
    const rawFullName = profile?.full_name || user?.user_metadata?.full_name;
    const parts = rawFullName.split(' ');
    initialFirstName = parts[0];
    initialLastName = parts.slice(1).join(' ');
  }

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: initialFirstName,
      lastName: initialLastName,
      phone: profile?.phone || user?.user_metadata?.phone || '',
      university: profile?.university || user?.user_metadata?.university || '',
      level: user?.user_metadata?.level || '',
    }
  });

  useEffect(() => {
    // Sync when user/profile loads
    if (profile || user) {
      if (!initialFirstName && (profile?.full_name || user?.user_metadata?.full_name)) {
        const rawFullName = profile?.full_name || user?.user_metadata?.full_name;
        const parts = rawFullName.split(' ');
        setValue('firstName', parts[0]);
        setValue('lastName', parts.slice(1).join(' '));
      } else {
        if (profile?.first_name || user?.user_metadata?.first_name) {
          setValue('firstName', profile?.first_name || user?.user_metadata?.first_name);
        }
        if (profile?.last_name || user?.user_metadata?.last_name) {
          setValue('lastName', profile?.last_name || user?.user_metadata?.last_name);
        }
      }
      if (profile?.phone || user?.user_metadata?.phone) {
        setValue('phone', profile?.phone || user?.user_metadata?.phone);
      }
      if (profile?.university || user?.user_metadata?.university) {
        setValue('university', profile?.university || user?.user_metadata?.university);
      }
      if (user?.user_metadata?.level) {
        setValue('level', user.user_metadata.level);
      }

      if (profile?.avatar_url) setAvatarUrl(profile.avatar_url);
      else if (user?.user_metadata?.avatar_url) setAvatarUrl(user.user_metadata.avatar_url);

      if (profile?.cover_url) setCoverUrl(profile.cover_url);
      else if (user?.user_metadata?.cover_url) setCoverUrl(user.user_metadata.cover_url);
    }
  }, [user, profile, setValue, initialFirstName]);

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      const updates = {
        first_name: data.firstName,
        last_name: data.lastName,
        full_name: `${data.firstName} ${data.lastName}`,
        phone: data.phone,
        university: data.university,
        level: data.level,
        avatar_url: avatarUrl,
        cover_url: coverUrl,
        updated_at: new Date().toISOString(),
      };

      // 1. Update auth.users metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: updates
      });

      if (authError) throw authError;

      // 2. Try to update public.profiles if exists
      if (user?.id) {
        await supabase.from('profiles').update(updates).eq('id', user.id);
      }

      // 3. Refresh context state
      if (refreshProfile) {
        await refreshProfile();
      }

      toast.success(isCompleting ? "Profile completed!" : "Profile updated successfully!");
      showToast(isCompleting ? "Profile completed!" : "Profile updated successfully!");
      
      if (isCompleting) {
        navigate('/student/dashboard', { replace: true });
      } else {
        navigate(-1); // Go back
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to update profile");
      showToast(error.message || "Failed to update profile");
    } finally {
      setIsLoading(false);
    }
  };

  const InputField = ({ label, id, type: inputType, placeholder, error }: any) => (
    <div className="flex flex-col w-full mb-4">
      <label htmlFor={id} className="sk-label">
        {label}<span className="sk-req">*</span>
      </label>
      <input
        {...register(id)}
        type={inputType}
        id={id}
        placeholder={placeholder}
        aria-invalid={!!error}
        className="sk-input"
      />
      {error && <p className="text-[var(--color-error)] text-[13px] mt-1.5">{error.message}</p>}
    </div>
  );

  return (
    <div className="w-full min-h-screen flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans relative animate-fadeIn">
      <div className="max-w-xl mx-auto w-full flex flex-col flex-1">
        <PageHeader 
          title={isCompleting ? 'Complete Profile' : 'Edit Profile'}
          showBackButton={!isCompleting}
          onBack={() => navigate(-1)}
        />

        <div className="px-5 pb-10 pt-2">
          {isCompleting && (
            <div className="bg-[var(--color-accent-muted)] p-4 rounded-[var(--radius-input)] mb-6 border border-[var(--color-accent)]">
              <p className="text-[14px] text-[var(--color-accent-ink)] font-medium leading-relaxed">
                We need a little more information to set up your {role} account properly before you can continue.
              </p>
            </div>
          )}

          {/* Photos Header Card */}
          <div className="sk-card overflow-hidden mb-6">
            {/* Cover Banner */}
            <div className="h-32 w-full relative bg-[var(--color-surface-2)]">
              <img
                src={coverUrl}
                alt="Cover preview"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPhotoModalState({ isOpen: true, type: 'cover' })}
                className="absolute top-3 right-3 h-9 px-3.5 bg-white/95 text-[#1f2327] rounded-full flex items-center gap-1.5 shadow-sm hover:bg-white transition-colors cursor-pointer text-[13px] font-semibold"
              >
                <Camera size={15} />
                Change cover
              </button>
            </div>

            {/* Avatar section */}
            <div className="px-5 pb-5 flex items-end gap-4">
              <button
                type="button"
                onClick={() => setPhotoModalState({ isOpen: true, type: 'avatar' })}
                aria-label="Change profile photo"
                className="relative -mt-10 w-[84px] h-[84px] rounded-full border-4 border-[var(--color-card-bg)] overflow-hidden bg-[var(--color-surface-2)] cursor-pointer group shrink-0"
              >
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera size={20} className="text-white" />
                </span>
              </button>

              <div className="pb-1">
                <button
                  type="button"
                  onClick={() => setPhotoModalState({ isOpen: true, type: 'avatar' })}
                  className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--color-accent-ink)] hover:underline cursor-pointer"
                >
                  <Camera size={16} />
                  Change profile photo
                </button>
                <p className="text-[13px] text-[var(--color-text-secondary)] mt-0.5">Tap the photo or cover to update</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-3">
              <InputField label="First Name" icon={User} id="firstName" type="text" placeholder="First name" error={errors.firstName} />
              <InputField label="Last Name" icon={User} id="lastName" type="text" placeholder="Last name" error={errors.lastName} />
            </div>

            <InputField label="Phone / WhatsApp" icon={Phone} id="phone" type="tel" placeholder="+233 50 123 4567" error={errors.phone} />

            {role === 'student' && (
              <div className="flex flex-col">
                <InputField label="University" icon={BookOpen} id="university" type="text" placeholder="e.g. KNUST, UG" error={errors.university} />
                <InputField label="Level" icon={Layers} id="level" type="text" placeholder="e.g. 200, 300" error={errors.level} />
              </div>
            )}

            <div className="mt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="sk-btn sk-btn-block"
              >
                {isLoading ? (
                  <span className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin" aria-label="Saving" />
                ) : (
                  <>
                    <Save size={18} />
                    {isCompleting ? 'Save & continue' : 'Save changes'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Interactive Photo Upload / Presets Modal */}
      {user && (
        <PhotoModal
          isOpen={photoModalState.isOpen}
          onClose={() => setPhotoModalState((prev) => ({ ...prev, isOpen: false }))}
          userId={user.id}
          type={photoModalState.type}
          currentUrl={photoModalState.type === 'avatar' ? avatarUrl : coverUrl}
          onSuccess={async (newUrl) => {
            if (photoModalState.type === 'avatar') {
              setAvatarUrl(newUrl);
            } else {
              setCoverUrl(newUrl);
            }
            if (refreshProfile) {
              await refreshProfile();
            }
          }}
        />
      )}
    </div>
  );
};

