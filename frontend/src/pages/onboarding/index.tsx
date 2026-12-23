import { useMeQuery } from '@/entities/user';
import { OnboardingForm } from '@/features/edit-profile';
import { Logo } from '@/shared/ui';

export const OnboardingPage = () => {
  const { data: me } = useMeQuery();
  const firstName = me?.name.split(' ')[0] ?? '';

  return (
    <div className="onboarding">
      <div className="onboarding__card">
        <Logo />
        <h1>Привет, {firstName}!</h1>
        <p>Два вопроса, чтобы подобрать события рядом с вами и по интересам.</p>
        <OnboardingForm />
      </div>
    </div>
  );
};
