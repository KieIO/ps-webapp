import { Alert, Button, Form, Input } from 'antd';
import { env } from '@/config/env';
import { DEV_MOCK_USERS } from '../../mock/devUsers';
import { useLogin } from '../../hooks/useLogin';
import type { LoginRequest } from '../../schemas/auth.schema';
import styles from './LoginForm.module.scss';

export function LoginForm() {
  const [form] = Form.useForm<LoginRequest>();
  const { mutate, isPending, error } = useLogin();

  const onFinish = (values: LoginRequest) => {
    mutate(values);
  };

  const devPassword = env.useAuthMock ? 'dev' : 'ps123';

  /**
   * Local API seeds both `admin@pokeslide.com` (canonical) and `admin@pokeslide.dev`
   * (Dev Admin). Quick-fill Admin should hit the canonical account so profile/avatar
   * demos match the header session.
   */
  const resolveQuickFillEmail = (email: string) => {
    if (env.useAuthMock) return email;
    if (email === 'admin@pokeslide.dev') return 'admin@pokeslide.com';
    return email;
  };

  const fillDevAccount = (email: string) => {
    form.setFieldsValue({ email: resolveQuickFillEmail(email), password: devPassword });
  };

  const errorMessage = error instanceof Error ? error.message : 'Check them and try again.';

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={onFinish}
      requiredMark={false}
      className={styles.form}
      initialValues={env.useAuthMock ? { password: 'dev' } : undefined}
    >
      {(import.meta.env.DEV || env.showTestAccounts) && (
        <Alert
          type="info"
          showIcon
          message={env.useAuthMock ? 'Dev auth mock active' : 'Local API auth'}
          description={
            <div className={styles.devHint}>
              <p>
                {env.useAuthMock
                  ? 'Any listed email works with any password. Quick fill:'
                  : `Seeded dev accounts use password "${devPassword}". Quick fill:`}
              </p>
              <div className={styles.devAccounts}>
                {DEV_MOCK_USERS.map((user) => (
                  <Button
                    key={user.email}
                    size="small"
                    type="link"
                    className={styles.devAccountButton}
                    onClick={() => fillDevAccount(user.email)}
                  >
                    {user.role}
                  </Button>
                ))}
              </div>
            </div>
          }
          className={styles.devAlert}
        />
      )}

      {error ? (
        <Alert
          type="error"
          showIcon
          message="Incorrect email or password"
          description={errorMessage}
          className={styles.errorAlert}
        />
      ) : null}

      <div className={styles.fields}>
        <Form.Item
          name="email"
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
          className={styles.field}
        >
          <Input
            aria-label="Email"
            placeholder="Enter your email"
            autoComplete="email"
            className={styles.input}
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[{ required: true, message: 'Please enter your password' }]}
          className={styles.field}
          validateStatus={error ? 'error' : undefined}
        >
          <Input.Password
            aria-label="Password"
            placeholder="Password"
            autoComplete="current-password"
            className={styles.input}
          />
        </Form.Item>
      </div>

      <Form.Item className={styles.submit}>
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          block
          loading={isPending}
          className={styles.submitButton}
        >
          Sign In
        </Button>
      </Form.Item>
    </Form>
  );
}
